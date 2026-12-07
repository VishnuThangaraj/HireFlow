import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it, mock } from "node:test";
import type { UploadApiResponse } from "cloudinary";
import { PROFILE_IMAGE_MAX_BYTES } from "@hireflow/shared";
import app from "../../src/app.js";
import { connectDatabase, disconnectDatabase } from "../../src/config/database.js";
import env from "../../src/config/env.js";
import { UserModel } from "../../src/modules/auth/user.model.js";
import {
  defaultProfileImageCloudGateway,
  updateUserProfileImage,
} from "../../src/modules/auth/auth.service.js";

function getTestMongoUri(): string {
  const base =
    env.MONGODB_URI ||
    "mongodb://mongoadmin:frostednuggets@127.0.0.1:27017/hireflow?directConnection=true&authSource=admin";
  const url = new URL(base);
  url.pathname = "/hireflow_test";
  return url.toString();
}

function makePngBuffer(extraBytes = 0): Buffer {
  const header = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    0x49, 0x48, 0x44, 0x52,
  ]);
  return extraBytes > 0
    ? Buffer.concat([header, Buffer.alloc(extraBytes, 0x01)])
    : header;
}

function makeJpegBuffer(extraBytes = 0): Buffer {
  const header = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
  return extraBytes > 0
    ? Buffer.concat([header, Buffer.alloc(extraBytes, 0x02)])
    : header;
}

function makeWebpBuffer(extraBytes = 0): Buffer {
  const header = Buffer.from("RIFF\x24\x00\x00\x00WEBPVP8 ", "latin1");
  return extraBytes > 0
    ? Buffer.concat([header, Buffer.alloc(extraBytes, 0x03)])
    : header;
}

async function requestJson(
  baseUrl: string,
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string;
  } = {},
) {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json()) as Record<string, any>;
  return { status: res.status, data };
}

describe("User Profile Image Upload, Validation & Cloudinary Cleanup", () => {
  let server: http.Server;
  let baseUrl: string;
  let userId = "";
  let userToken = "";

  before(async () => {
    await connectDatabase(getTestMongoUri());
    await UserModel.deleteMany({});

    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const reg = await requestJson(baseUrl, "/api/auth/register", {
      method: "POST",
      body: {
        name: "Avatar Tester",
        email: "avatar-tester@example.com",
        password: "Password123!",
      },
    });
    userToken = reg.data.data.token;
    userId = reg.data.data.user.id;
    assert.equal(reg.data.data.user.profileImageUrl, null);
  });

  after(async () => {
    mock.restoreAll();
    await UserModel.deleteMany({});
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await disconnectDatabase();
  });

  it("rejects unauthenticated, missing, empty, unsupported, spoofed, and oversized (>2MB) images", async () => {
    // Unauthenticated upload & delete
    const unauthUpload = await fetch(`${baseUrl}/api/auth/me/profile-image`, {
      method: "PATCH",
      body: new FormData(),
    });
    assert.equal(unauthUpload.status, 401);

    const unauthDelete = await fetch(`${baseUrl}/api/auth/me/profile-image`, {
      method: "DELETE",
    });
    assert.equal(unauthDelete.status, 401);

    // Missing file
    const missingRes = await fetch(`${baseUrl}/api/auth/me/profile-image`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${userToken}` },
      body: new FormData(),
    });
    assert.equal(missingRes.status, 400);

    // Empty file (0 bytes)
    const emptyForm = new FormData();
    emptyForm.append(
      "file",
      new Blob([], { type: "image/png" }),
      "empty.png",
    );
    const emptyRes = await fetch(`${baseUrl}/api/auth/me/profile-image`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${userToken}` },
      body: emptyForm,
    });
    assert.equal(emptyRes.status, 400);

    // Unsupported extension / MIME (SVG & PDF)
    const svgForm = new FormData();
    svgForm.append(
      "file",
      new Blob(["<svg xmlns='http://www.w3.org/2000/svg'></svg>"], {
        type: "image/svg+xml",
      }),
      "avatar.svg",
    );
    const svgRes = await fetch(`${baseUrl}/api/auth/me/profile-image`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${userToken}` },
      body: svgForm,
    });
    assert.equal(svgRes.status, 400);

    // Spoofed PNG (plain text renamed to .png with image/png MIME)
    const spoofedForm = new FormData();
    spoofedForm.append(
      "file",
      new Blob(["#!/bin/sh\necho pwned"], { type: "image/png" }),
      "spoofed.png",
    );
    const spoofedRes = await fetch(`${baseUrl}/api/auth/me/profile-image`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${userToken}` },
      body: spoofedForm,
    });
    assert.equal(spoofedRes.status, 400);

    // Exceeds default 2 MB limit
    const oversizedBuf = makePngBuffer(PROFILE_IMAGE_MAX_BYTES + 1);
    const oversizedForm = new FormData();
    oversizedForm.append(
      "file",
      new Blob([new Uint8Array(oversizedBuf)], { type: "image/png" }),
      "too-big.png",
    );
    const oversizedRes = await fetch(`${baseUrl}/api/auth/me/profile-image`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${userToken}` },
      body: oversizedForm,
    });
    assert.equal(oversizedRes.status, 400);
    const oversizedBody = (await oversizedRes.json()) as Record<string, any>;
    assert.match(oversizedBody.message, /2MB/i);

    // Respects configurable PROFILE_IMAGE_MAX_BYTES option
    const originalMaxBytes = env.PROFILE_IMAGE_MAX_BYTES;
    try {
      env.PROFILE_IMAGE_MAX_BYTES = 1024;
      const smallLimitBuf = makePngBuffer(1024);
      const customLimitForm = new FormData();
      customLimitForm.append(
        "file",
        new Blob([new Uint8Array(smallLimitBuf)], { type: "image/png" }),
        "over-custom-limit.png",
      );
      const customLimitRes = await fetch(
        `${baseUrl}/api/auth/me/profile-image`,
        {
          method: "PATCH",
          headers: { Authorization: `Bearer ${userToken}` },
          body: customLimitForm,
        },
      );
      assert.equal(customLimitRes.status, 400);
    } finally {
      env.PROFILE_IMAGE_MAX_BYTES = originalMaxBytes;
    }
  });

  it("uploads to Cloudinary, removes old image on update, and cleans image on delete", async () => {
    let uploadCounter = 0;
    const uploadedCalls: Array<{
      folder?: string;
      resource_type?: string;
      publicId: string;
    }> = [];
    const removedCalls: Array<{
      publicId: string;
      resourceType?: string;
      deliveryType?: string;
    }> = [];

    const uploadMock = mock.method(
      defaultProfileImageCloudGateway,
      "upload",
      async (buffer: Buffer, options: Record<string, any> = {}) => {
        uploadCounter += 1;
        const publicId = `hireflow/profile-images/avatar_${uploadCounter}`;
        uploadedCalls.push({
          folder: options.folder,
          resource_type: options.resource_type,
          publicId,
        });
        return {
          public_id: publicId,
          asset_id: `asset_${uploadCounter}`,
          resource_type: "image",
          type: "upload",
          version: uploadCounter,
          format: "png",
          bytes: buffer.length,
          secure_url: `https://res.cloudinary.com/demo/image/upload/v${uploadCounter}/${publicId}.png`,
        } as UploadApiResponse;
      },
    );

    const removeMock = mock.method(
      defaultProfileImageCloudGateway,
      "remove",
      async (publicId: string, resourceType?: string, deliveryType?: string) => {
        removedCalls.push({ publicId, resourceType, deliveryType });
      },
    );

    try {
      // 1. Initial upload (PNG)
      const form1 = new FormData();
      form1.append(
        "file",
        new Blob([new Uint8Array(makePngBuffer(256))], { type: "image/png" }),
        "first-avatar.png",
      );
      const upload1 = await fetch(`${baseUrl}/api/auth/me/profile-image`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${userToken}` },
        body: form1,
      });
      assert.equal(upload1.status, 200);
      const data1 = (await upload1.json()) as Record<string, any>;
      assert.equal(
        data1.data.user.profileImageUrl,
        "https://res.cloudinary.com/demo/image/upload/v1/hireflow/profile-images/avatar_1.png",
      );
      assert.equal(uploadedCalls.length, 1);
      assert.match(uploadedCalls[0].folder ?? "", /profile-images$/);
      assert.equal(uploadedCalls[0].resource_type, "image");
      assert.equal(removedCalls.length, 0);

      // 2. Replace with JPEG -> removes old Cloudinary image
      const form2 = new FormData();
      form2.append(
        "file",
        new Blob([new Uint8Array(makeJpegBuffer(256))], { type: "image/jpeg" }),
        "second-avatar.jpg",
      );
      const upload2 = await fetch(`${baseUrl}/api/auth/me/profile-image`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${userToken}` },
        body: form2,
      });
      assert.equal(upload2.status, 200);
      const data2 = (await upload2.json()) as Record<string, any>;
      assert.equal(
        data2.data.user.profileImageUrl,
        "https://res.cloudinary.com/demo/image/upload/v2/hireflow/profile-images/avatar_2.png",
      );
      assert.equal(removedCalls.length, 1);
      assert.deepEqual(removedCalls[0], {
        publicId: "hireflow/profile-images/avatar_1",
        resourceType: "image",
        deliveryType: "upload",
      });

      // 3. Replace with WebP -> removes second Cloudinary image
      const form3 = new FormData();
      form3.append(
        "file",
        new Blob([new Uint8Array(makeWebpBuffer(128))], { type: "image/webp" }),
        "third-avatar.webp",
      );
      const upload3 = await fetch(`${baseUrl}/api/auth/me/profile-image`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${userToken}` },
        body: form3,
      });
      assert.equal(upload3.status, 200);
      assert.equal(removedCalls.length, 2);
      assert.equal(
        removedCalls[1].publicId,
        "hireflow/profile-images/avatar_2",
      );

      // Verify /auth/me reflects latest image
      const meRes = await requestJson(baseUrl, "/api/auth/me", {
        token: userToken,
      });
      assert.equal(meRes.status, 200);
      assert.equal(
        meRes.data.data.user.profileImageUrl,
        "https://res.cloudinary.com/demo/image/upload/v3/hireflow/profile-images/avatar_3.png",
      );

      // 4. Delete profile image -> cleans Cloudinary image & clears user field
      const delRes = await requestJson(baseUrl, "/api/auth/me/profile-image", {
        method: "DELETE",
        token: userToken,
      });
      assert.equal(delRes.status, 200);
      assert.equal(delRes.data.data.user.profileImageUrl, null);
      assert.equal(removedCalls.length, 3);
      assert.deepEqual(removedCalls[2], {
        publicId: "hireflow/profile-images/avatar_3",
        resourceType: "image",
        deliveryType: "upload",
      });

      const dbUser = await UserModel.findById(userId).lean();
      assert.equal(dbUser?.profileImage, null);

      // 5. Idempotent delete when no profile image exists
      const delAgainRes = await requestJson(
        baseUrl,
        "/api/auth/me/profile-image",
        {
          method: "DELETE",
          token: userToken,
        },
      );
      assert.equal(delAgainRes.status, 200);
      assert.equal(delAgainRes.data.data.user.profileImageUrl, null);
      assert.equal(removedCalls.length, 3);
    } finally {
      uploadMock.mock.restore();
      removeMock.mock.restore();
    }
  });

  it("cleans up newly uploaded Cloudinary asset if DB save fails", async () => {
    const cleanedIds: string[] = [];
    const saveMock = mock.method(UserModel.prototype, "save", async () => {
      throw new Error("Simulated DB save failure");
    });

    const mockFile = {
      originalname: "rollback.png",
      mimetype: "image/png",
      size: 64,
      buffer: makePngBuffer(48),
    } as Express.Multer.File;

    try {
      await assert.rejects(
        () =>
          updateUserProfileImage(userId, mockFile, {
            async upload(buffer) {
              return {
                public_id: "hireflow/profile-images/orphan_1",
                asset_id: "asset_orphan",
                resource_type: "image",
                type: "upload",
                version: 1,
                format: "png",
                bytes: buffer.length,
                secure_url:
                  "https://res.cloudinary.com/demo/image/upload/v1/orphan_1.png",
              } as UploadApiResponse;
            },
            async remove(publicId) {
              cleanedIds.push(publicId);
            },
          }),
        { message: "Simulated DB save failure" },
      );

      assert.deepEqual(cleanedIds, ["hireflow/profile-images/orphan_1"]);
    } finally {
      saveMock.mock.restore();
    }
  });
});
