"use server";

import { private_api_call } from "@/actions/private_api_call";
import { ActionResult } from "@/types/api";
import { PublisherResponse } from "@/types/publisher";

export async function createPublisherAction(input: { name: string }): Promise<ActionResult<PublisherResponse>> {
  try {
    return await private_api_call<PublisherResponse>({ path: "publishers", method: "POST", body: input });
  } catch (error) {
    console.error("createPublisherAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to create publisher" };
  }
}

export async function updatePublisherAction(id: number, input: { name: string }): Promise<ActionResult<PublisherResponse>> {
  try {
    return await private_api_call<PublisherResponse>({ path: `publishers/${id}`, method: "PUT", body: input });
  } catch (error) {
    console.error("updatePublisherAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to update publisher" };
  }
}

export async function deletePublisherAction(id: number): Promise<ActionResult<null>> {
  try {
    return await private_api_call<null>({ path: `publishers/${id}`, method: "DELETE" });
  } catch (error) {
    console.error("deletePublisherAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to delete publisher" };
  }
}
