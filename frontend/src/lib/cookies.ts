"use server";
import { cookies } from "next/headers";

const isProd = process.env.NODE_ENV === "production";

export const getCookie = async (name: string) => {
  const c = await cookies();
  return c.get(name)?.value;
};

export const setCookie = async (name: string, value: string, maxAgeSeconds?: number) => {
  const c = await cookies();
  c.set(name, value, {
    sameSite: "lax",
    path: "/",
    secure: isProd,
    httpOnly: true,
    maxAge: maxAgeSeconds ?? 60 * 60 * 24 * 7, // 7 days, matches backend JWT_EXPIRES_IN default
  });
};

export const deleteCookie = async (name: string) => {
  const c = await cookies();
  c.delete(name);
};
