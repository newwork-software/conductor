import { StartSubWfNameVersionMachineContext } from "./types";

import { queryClient } from "queryClient";
import { fetchWithContext, fetchContextNonHook } from "plugins/fetch";

import { logger } from "utils/logger";
import { WORKFLOW_METADATA_NAMES_AND_VERSIONS_URL } from "utils/constants/api";

const fetchContext = fetchContextNonHook();

export const fetchWfNamesAndVersions = async ({
  authHeaders: headers,
}: StartSubWfNameVersionMachineContext) => {
  const url = WORKFLOW_METADATA_NAMES_AND_VERSIONS_URL;
  try {
    const response = await queryClient.fetchQuery(
      [fetchContext.stack, url],
      () => fetchWithContext(url, fetchContext, { headers }),
    );
    const result = new Map<string, number[]>();
    for (const [name, summaries] of Object.entries(response)) {
      result.set(
        name,
        (summaries as Array<{ version: number }>)
          .map((summary) => summary.version)
          .sort((a, b) => a - b),
      );
    }
    return result;
  } catch (error) {
    logger.error("Fetching Wf short", error);
    return Promise.reject({ message: "Error fetching wf short" });
  }
};
