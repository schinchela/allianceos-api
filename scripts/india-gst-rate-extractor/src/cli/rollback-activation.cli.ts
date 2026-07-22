import { resolve } from "node:path";
import type {
  IndiaGstActivationRegistry,
} from "../contracts/indiaGstActivation.types.js";
import {
  rollbackActivation,
} from "../activation/activationRegistry.service.js";
import {
  validateActivationRegistry,
} from "../activation/activationRegistry.validator.js";
import {
  readJson,
  writeJson,
} from "../shared/files.js";
import {
  parseArgs,
  requiredArg,
} from "./args.js";

function optionalArg(
  args: Record<
    string,
    string | boolean
  >,
  name: string,
): string | undefined {
  const value = args[name];

  if (
    typeof value !== "string" ||
    value.trim().length === 0
  ) {
    return undefined;
  }

  return value.trim();
}

const args = parseArgs(
  process.argv.slice(2),
);

const registryPath = resolve(
  requiredArg(args, "registry"),
);
const activationId =
  requiredArg(args, "activation");
const reportPath = resolve(
  requiredArg(args, "report"),
);
const operatorId =
  requiredArg(args, "operator");
const reason =
  requiredArg(args, "reason");
const operatorName =
  optionalArg(
    args,
    "operator-name",
  );
const reference =
  optionalArg(
    args,
    "reference",
  );

const registry =
  await readJson<IndiaGstActivationRegistry>(
    registryPath,
  );

const result =
  rollbackActivation(
    registry,
    {
      activationId,
      operator: {
        operatorId,
        reason,
        ...(operatorName
          ? { operatorName }
          : {}),
        ...(reference
          ? { reference }
          : {}),
      },
    },
  );

const registryIssues =
  result.valid
    ? validateActivationRegistry(
        result.registry,
      )
    : [];
const valid =
  result.valid &&
  !registryIssues.some(
    (issue) =>
      issue.severity === "ERROR",
  );
const issues = [
  ...result.issues,
  ...registryIssues,
];

await writeJson(
  reportPath,
  {
    valid,
    rolledBack:
      valid && result.rolledBack,
    rolledBackActivationId:
      result.rolledBackActivationId,
    restoredActivationId:
      result.restoredActivationId,
    activeActivationId:
      result.activeActivationId,
    errorCount:
      issues.filter(
        (issue) =>
          issue.severity ===
          "ERROR",
      ).length,
    warningCount:
      issues.filter(
        (issue) =>
          issue.severity ===
          "WARNING",
      ).length,
    issues,
  },
);

if (valid) {
  await writeJson(
    registryPath,
    result.registry,
  );
}

console.log(
  JSON.stringify(
    {
      registryPath:
        valid ? registryPath : null,
      reportPath,
      valid,
      rolledBack:
        valid && result.rolledBack,
      rolledBackActivationId:
        result.rolledBackActivationId,
      restoredActivationId:
        result.restoredActivationId,
      activeActivationId:
        result.activeActivationId,
    },
    null,
    2,
  ),
);

if (!valid) {
  throw new Error(
    `GST activation rollback failed. Review ${reportPath}. Registry was not changed.`,
  );
}
