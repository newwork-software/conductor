import { useMemo } from "react";
import {
  useFetch,
  STALE_TIME_WORKFLOW_DEFS,
} from "../query";
import { WORKFLOW_METADATA_NAMES_AND_VERSIONS_URL } from "../constants/api";

interface WorkflowDefSummary {
  name: string;
  version: number;
}

export function useWorkflowNamesAndVersionsQuery(): [
  Map<string, number[]>,
  ReturnType<typeof useFetch>,
] {
  const fetchResult = useFetch<Record<string, WorkflowDefSummary[]>>(
    WORKFLOW_METADATA_NAMES_AND_VERSIONS_URL,
    {
    staleTime: STALE_TIME_WORKFLOW_DEFS,
    },
  );

  return [
    useMemo(() => {
      const result = new Map<string, number[]>();
      if (fetchResult.data) {
        for (const [name, summaries] of Object.entries(fetchResult.data)) {
          result.set(
            name,
            summaries.map((summary) => summary.version).sort((a, b) => a - b),
          );
        }
      }
      return result;
    }, [fetchResult.data]),
    fetchResult,
  ];
}
