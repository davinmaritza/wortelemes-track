import test from "node:test";
import assert from "node:assert/strict";
import {
  LEARNING_ADMIN_EMAIL,
  learningLoginEmail,
  learningUserIdentity,
  passwordChangeInput,
} from "../src/lib/learning/account.ts";

test("admin username resolves to its managed Auth identity while email login remains compatible", () => {
  assert.equal(learningLoginEmail(" admin "), LEARNING_ADMIN_EMAIL);
  assert.equal(learningLoginEmail("ADMIN"), LEARNING_ADMIN_EMAIL);
  assert.equal(
    learningLoginEmail(" Family@Example.test "),
    "family@example.test",
  );
  for (const input of [
    null,
    "",
    "other-username",
    "admin@example",
    "x".repeat(255),
  ])
    assert.throws(() => learningLoginEmail(input));
});

test("learning administrator permissions require server-managed access and role flags", () => {
  assert.equal(
    learningUserIdentity({ id: "a", app_metadata: { learning_admin: true } }),
    null,
  );
  const member = learningUserIdentity({
    id: "a",
    app_metadata: { learning_access: true },
    user_metadata: { learning_admin: true },
  });
  assert.equal(member?.admin, false);
  assert.equal(
    learningUserIdentity({
      id: "a",
      app_metadata: { learning_access: true, learning_admin: "true" },
    })?.admin,
    false,
  );
  assert.equal(
    learningUserIdentity({
      id: "a",
      app_metadata: { learning_access: true, learning_admin: true },
    })?.admin,
    true,
  );
});

test("learners and administrators both receive self-service password capability", () => {
  for (const role of [false, true]) {
    const user = learningUserIdentity({
      id: "account-1",
      app_metadata: {
        learning_access: true,
        learning_admin: role,
        learning_username: "admin",
      },
      user_metadata: { display_name: "Pengelola" },
    });
    assert.equal(user?.canChangePassword, true);
    assert.equal(user?.name, "Pengelola");
  }
});

test("password changes preserve exact input and do not accept a target account identifier", () => {
  assert.deepEqual(
    passwordChangeInput({
      currentPassword: " current-fixture ",
      newPassword: " new-fixture-password ",
      userId: "another-account",
    }),
    {
      currentPassword: " current-fixture ",
      newPassword: " new-fixture-password ",
    },
  );
});

test("password changes require the current password and reject unchanged or invalid new values", () => {
  assert.throws(() => passwordChangeInput(null));
  assert.throws(() =>
    passwordChangeInput({
      currentPassword: "",
      newPassword: "a-valid-fixture-password",
    }),
  );
  assert.throws(() =>
    passwordChangeInput({
      currentPassword: "same-fixture-password",
      newPassword: "same-fixture-password",
    }),
  );
  for (const newPassword of ["short", "x".repeat(129), 123456789012])
    assert.throws(() =>
      passwordChangeInput({ currentPassword: "current-fixture", newPassword }),
    );
});
