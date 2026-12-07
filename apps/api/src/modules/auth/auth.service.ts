import bcrypt from "bcryptjs";
import type { UserRole } from "@hireflow/shared";
import AppError from "../../common/errors/AppError.js";
import { signAuthToken } from "../../common/utils/jwt.js";
import { User, type IUser } from "./user.model.js";
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from "./auth.validation.js";

export interface PublicUserDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthResult {
  user: PublicUserDto;
  token: string;
}

function toPublicUser(user: Pick<IUser, "_id" | "name" | "email" | "role" | "createdAt">): PublicUserDto {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const existing = await User.findOne({ email: input.email }).lean();
  if (existing) {
    throw new AppError("An account with this email already exists", 409, [
      { field: "email", message: "An account with this email already exists" },
    ]);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const created = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
    role: "user",
  });

  const token = signAuthToken({
    sub: created._id.toString(),
    email: created.email,
    role: created.role,
  });

  return {
    user: toPublicUser(created),
    token,
  };
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const user = await User.findOne({ email: input.email }).select("+passwordHash");
  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError("Invalid email or password", 401);
  }

  const token = signAuthToken({
    sub: user._id.toString(),
    email: user.email,
    role: user.role,
  });

  return {
    user: toPublicUser(user),
    token,
  };
}

export async function getCurrentUser(userId: string): Promise<PublicUserDto> {
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new AppError("User not found", 404);
  }

  return toPublicUser(user as Pick<IUser, "_id" | "name" | "email" | "role" | "createdAt">);
}

export async function updateUserProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<AuthResult> {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (input.email !== undefined && input.email !== user.email) {
    const existing = await User.findOne({
      email: input.email,
      _id: { $ne: user._id },
    }).lean();

    if (existing) {
      throw new AppError("An account with this email already exists", 409, [
        { field: "email", message: "An account with this email already exists" },
      ]);
    }
    user.email = input.email;
  }

  if (input.name !== undefined) {
    user.name = input.name;
  }

  await user.save();

  const token = signAuthToken({
    sub: user._id.toString(),
    email: user.email,
    role: user.role,
  });

  return {
    user: toPublicUser(user),
    token,
  };
}

export async function changeUserPassword(
  userId: string,
  input: ChangePasswordInput,
): Promise<void> {
  const user = await User.findById(userId).select("+passwordHash");
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const passwordMatches = await bcrypt.compare(
    input.currentPassword,
    user.passwordHash,
  );
  if (!passwordMatches) {
    throw new AppError("Current password is incorrect", 400, [
      { field: "currentPassword", message: "Current password is incorrect" },
    ]);
  }

  user.passwordHash = await bcrypt.hash(input.newPassword, 10);
  await user.save();
}
