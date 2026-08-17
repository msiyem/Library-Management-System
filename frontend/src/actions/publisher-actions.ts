"use server";

import { private_api_call } from "./private_api_call";
import { ActionResult } from "@/types/api";
import { PublisherResponse } from "@/types/publisher";

export async function getPublishers(): Promise<ActionResult<PublisherResponse[]>> {
  try {
    const result = await private_api_call<{ publishers: PublisherResponse[] }>({ path: "publishers", method: "GET" });
    if (!result.success || !result.data) return { success: false, data: null, message: result.message };
    return { success: true, data: result.data.publishers };
  } catch (error) {
    console.error("getPublishers failed:", error);
    return { success: false, data: null, message: "Failed to load publishers" };
  }
}
