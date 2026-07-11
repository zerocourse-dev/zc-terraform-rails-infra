// ZeroCourse grader for zc-terraform-rails-infra.
//
// Runs `terraform fmt -check`, `terraform validate`, and `terraform plan`
// against a LocalStack endpoint, parses the plan JSON, and writes
// test-results.json in the RSpec-compatible schema the grading pipeline
// stores. You never need to touch this file.
//
// Requires: terraform on PATH, a LocalStack endpoint reachable at
// $AWS_ENDPOINT_URL (defaults to http://localhost:4566), and the DynamoDB
// lock table + state bucket created by scripts/bootstrap-backend.sh.
import { execFileSync } from "node:child_process";
import { writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TF_DIR = join(ROOT, "terraform");
const examples = [];
const started = Date.now();

function record(description, passed, exception = null) {
  examples.push({
    description,
    full_description: `Terraform Rails Infra: ${description}`,
    status: passed ? "passed" : "failed",
    file_path: "terraform",
    line_number: null,
    run_time: 0,
    exception: passed ? null : String(exception ?? "check failed"),
  });
  console.log(`${passed ? "PASS" : "FAIL"} — ${description}${passed ? "" : `\n      ${String(exception ?? "").split("\n").slice(0, 4).join("\n      ")}`}`);
}

function tf(args, opts = {}) {
  return execFileSync("terraform", [`-chdir=${TF_DIR}`, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env },
    ...opts,
  });
}

// ---- fmt + validate --------------------------------------------------------
try {
  tf(["fmt", "-check", "-recursive"]);
  record("terraform fmt -check is clean", true);
} catch (e) {
  record("terraform fmt -check is clean", false, e.stderr || e.stdout || e.message);
}

let inited = false;
try {
  tf(["init", "-input=false", "-no-color"]);
  inited = true;
  record("terraform init succeeds (S3 backend + DynamoDB lock)", true);
} catch (e) {
  record("terraform init succeeds (S3 backend + DynamoDB lock)", false, e.stderr || e.stdout || e.message);
}

if (inited) {
  try {
    tf(["validate", "-no-color"]);
    record("terraform validate passes", true);
  } catch (e) {
    record("terraform validate passes", false, e.stderr || e.stdout || e.message);
  }
}

// ---- plan + resource assertions -------------------------------------------
let plan = null;
if (inited) {
  try {
    tf(["plan", "-input=false", "-no-color", "-out=plan.tfplan"]);
    const planJson = tf(["show", "-json", "plan.tfplan"], { maxBuffer: 64 * 1024 * 1024 });
    plan = JSON.parse(planJson);
    record("terraform plan succeeds", true);
  } catch (e) {
    record("terraform plan succeeds", false, e.stderr || e.stdout || e.message);
  }
}

// Flatten planned resources (root + child modules).
function collectResources(plan) {
  const out = [];
  const walk = (module) => {
    for (const r of module?.resources ?? []) out.push(r);
    for (const child of module?.child_modules ?? []) walk(child);
  };
  walk(plan?.planned_values?.root_module);
  return out;
}

const resources = plan ? collectResources(plan) : [];
const byType = (t) => resources.filter((r) => r.type === t);
const count = (t) => byType(t).length;

// Subnet public/private split: LocalStack-agnostic — read map_public_ip_on_launch.
function subnetSplit() {
  const subnets = byType("aws_subnet");
  const pub = subnets.filter((s) => s.values?.map_public_ip_on_launch === true);
  const priv = subnets.filter((s) => s.values?.map_public_ip_on_launch !== true);
  return { pub: pub.length, priv: priv.length, total: subnets.length };
}

if (plan) {
  const rds = count("aws_db_instance") + count("aws_rds_cluster");
  const cache = count("aws_elasticache_cluster") + count("aws_elasticache_replication_group");
  const compute = count("aws_instance") + count("aws_launch_template") + count("aws_autoscaling_group");
  const { pub, priv, total } = subnetSplit();

  record("plan contains an aws_vpc", count("aws_vpc") >= 1, `found ${count("aws_vpc")}`);
  record("plan contains at least 4 subnets", total >= 4, `found ${total}`);
  record("plan has at least 2 public subnets (map_public_ip_on_launch = true)", pub >= 2, `found ${pub} public of ${total}`);
  record("plan has at least 2 private subnets", priv >= 2, `found ${priv} private of ${total}`);
  record("plan contains an RDS PostgreSQL instance or cluster", rds >= 1, `found ${rds}`);
  record("plan contains an ElastiCache Redis resource", cache >= 1, `found ${cache}`);
  record("plan contains an S3 bucket", count("aws_s3_bucket") >= 1, `found ${count("aws_s3_bucket")}`);
  record("plan contains compute (instance / launch template / ASG)", compute >= 1, `found ${compute}`);
  record("plan contains an Application Load Balancer (aws_lb)", count("aws_lb") >= 1, `found ${count("aws_lb")}`);
  record("plan defines at least 3 security groups", count("aws_security_group") >= 3, `found ${count("aws_security_group")}`);
  record("plan defines an internet gateway", count("aws_internet_gateway") >= 1, `found ${count("aws_internet_gateway")}`);
  record("plan defines a NAT gateway for private egress", count("aws_nat_gateway") >= 1, `found ${count("aws_nat_gateway")}`);

  // Sanity: RDS is not publicly accessible, and everything is tagged.
  const rdsInsts = byType("aws_db_instance");
  const rdsPrivate = rdsInsts.length === 0 || rdsInsts.every((r) => r.values?.publicly_accessible !== true);
  record("RDS instances are not publicly accessible", rdsPrivate, "an aws_db_instance has publicly_accessible = true");

  const taggable = resources.filter((r) => ["aws_vpc", "aws_subnet", "aws_s3_bucket", "aws_db_instance", "aws_lb"].includes(r.type));
  const tagged = taggable.length > 0 && taggable.every((r) => r.values?.tags && Object.keys(r.values.tags).length > 0);
  record("core resources carry tags", tagged, "a core resource has no tags");
} else {
  for (const d of [
    "plan contains an aws_vpc", "plan contains at least 4 subnets",
    "plan has at least 2 public subnets (map_public_ip_on_launch = true)",
    "plan has at least 2 private subnets", "plan contains an RDS PostgreSQL instance or cluster",
    "plan contains an ElastiCache Redis resource", "plan contains an S3 bucket",
    "plan contains compute (instance / launch template / ASG)",
    "plan contains an Application Load Balancer (aws_lb)",
    "plan defines at least 3 security groups", "plan defines an internet gateway",
    "plan defines a NAT gateway for private egress", "RDS instances are not publicly accessible",
    "core resources carry tags",
  ]) record(d, false, "no plan produced");
}

// ---- Ansible playbook is valid YAML ---------------------------------------
try {
  const site = join(ROOT, "ansible", "site.yml");
  if (!existsSync(site)) throw new Error("ansible/site.yml is missing");
  const yaml = execFileSync("python3", ["-c",
    "import sys,yaml; d=yaml.safe_load(open(sys.argv[1])); assert isinstance(d, list) and len(d) >= 1 and 'tasks' in d[0], 'playbook must be a non-empty list of plays with tasks'; assert len(d[0]['tasks']) >= 3, 'expected >= 3 configuration tasks'",
    site], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  record("ansible/site.yml is a valid playbook with configuration tasks", true);
} catch (e) {
  record("ansible/site.yml is a valid playbook with configuration tasks", false, e.stderr || e.message);
}

// ---- write report ----------------------------------------------------------
const failures = examples.filter((e) => e.status === "failed").length;
writeFileSync(join(ROOT, "test-results.json"), JSON.stringify({
  version: "ZeroCourse Terraform Grader",
  examples,
  summary: { duration: (Date.now() - started) / 1000, example_count: examples.length, failure_count: failures, pending_count: 0 },
  summary_line: `${examples.length} examples, ${failures} failures`,
}, null, 2));
console.log(`\n${examples.length} examples, ${failures} failures`);
process.exit(failures > 0 ? 1 : 0);
