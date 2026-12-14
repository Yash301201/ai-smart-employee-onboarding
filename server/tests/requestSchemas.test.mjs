import assert from "node:assert/strict";
import test from "node:test";
import {
  assistantQuestionSchema,
  loginSchema,
  onboardingPlanSchema,
  registerUserSchema,
  taskUpdateSchema,
} from "../dist/validators/requestSchemas.js";

test("employee registration accepts valid account details", () => {
  const result = registerUserSchema.safeParse({
    name: "Jordan Lee",
    email: "jordan@example.com",
    password: "long-enough-password",
  });
  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.role, "employee");
});

test("registration rejects short passwords and malformed emails", () => {
  assert.equal(
    registerUserSchema.safeParse({
      name: "Jordan Lee",
      email: "invalid",
      password: "short",
    }).success,
    false,
  );
});

test("login requires a valid email and non-empty password", () => {
  assert.equal(
    loginSchema.safeParse({ email: "jordan@example.com", password: "secret" })
      .success,
    true,
  );
  assert.equal(
    loginSchema.safeParse({ email: "bad-email", password: "" }).success,
    false,
  );
});

test("onboarding plan requires at least one well-formed task", () => {
  const result = onboardingPlanSchema.safeParse({
    title: "First week",
    tasks: [{ title: "Meet your manager" }],
  });
  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.tasks[0].dayOffset, 0);
  assert.equal(
    onboardingPlanSchema.safeParse({ title: "First week", tasks: [] }).success,
    false,
  );
});

test("task status and assistant question validate allowed values", () => {
  assert.equal(taskUpdateSchema.safeParse({ status: "done" }).success, true);
  assert.equal(
    taskUpdateSchema.safeParse({ status: "blocked" }).success,
    false,
  );
  assert.equal(
    assistantQuestionSchema.safeParse({ question: "Where is the handbook?" })
      .success,
    true,
  );
  assert.equal(
    assistantQuestionSchema.safeParse({ question: "x" }).success,
    false,
  );
});
