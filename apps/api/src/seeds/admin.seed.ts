import bcrypt from "bcryptjs";
import { USER_ROLES, type UserRole } from "@hireflow/shared";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import "../config/env.js";
import { UserModel } from "../modules/auth/user.model.js";

const SALT_ROUNDS = 12;

function resolveAdminRole(rawRole: string | undefined): UserRole {
  const normalized = rawRole?.trim().toLowerCase();
  if (normalized && (USER_ROLES as readonly string[]).includes(normalized)) {
    return normalized as UserRole;
  }
  return "admin";
}

async function seedAdmin() {
  const name =
    process.env.ADMIN_NAME?.trim() ||
    process.env.ADMIN_FULL_NAME?.trim() ||
    "HireFlow Admin";
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD?.trim();
  const role = resolveAdminRole(process.env.ADMIN_ROLE);

  if (!email || !password) {
    throw new Error(
      "ADMIN_EMAIL and ADMIN_PASSWORD must be set in apps/api/.env before running the admin seed.",
    );
  }

  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters long.");
  }

  await connectDatabase();

  try {
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const existing = await UserModel.findOne({ email });

    if (existing) {
      existing.name = name;
      existing.passwordHash = passwordHash;
      existing.role = role;
      await existing.save();
      console.log(`Updated admin user: ${email} (role: ${role})`);
    } else {
      await UserModel.create({
        name,
        email,
        passwordHash,
        role,
      });
      console.log(`Created admin user: ${email} (role: ${role})`);
    }
  } finally {
    await disconnectDatabase();
  }
}

seedAdmin().catch((err) => {
  console.error("[ADMIN SEED ERROR]", err instanceof Error ? err.message : err);
  process.exit(1);
});
