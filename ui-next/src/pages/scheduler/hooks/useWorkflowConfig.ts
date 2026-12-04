import _nth from "lodash/nth";
import { useMemo } from "react";
import { fetchWithContext, useFetchContext } from "plugins/fetch";
import { getTemplateFromInputParams } from "../../runWorkflow/runWorkflowUtils";

export interface UseWorkflowConfigReturn {
  workflowNames: string[];
  workflowVersions: string[];
  workflowInputTemplate: string;
  setWorkflowType: (workflowType: string) => Promise<{
    workflowVersions: string[];
    workflowInputTemplate: string;
  }>;
  setWorkflowVersion: (
    workflowVersion: string | null,
    workflowType: string | null,
  ) => Promise<{
    workflowInputTemplate: string;
  }>;
}

export function useWorkflowConfig(
  workflowDefByVersions: any,
  currentWorkflowType: string | null,
  currentWorkflowVersions: string[],
  currentWorkflowInputTemplate: string,
  agentNames: string[] = [],
): UseWorkflowConfigReturn {
  const fetchContext = useFetchContext();
  const workflowNames = useMemo<string[]>(
    () => [
      ...new Set([
        ...(workflowDefByVersions
          ? Array.from<string>(workflowDefByVersions.get("lookups").keys())
          : []),
        ...agentNames,
      ]),
    ],
    [workflowDefByVersions, agentNames],
  );

  // Get workflow versions for the current workflow type
  const workflowVersions = useMemo<string[]>(() => {
    if (currentWorkflowType && workflowDefByVersions) {
      const versions = workflowDefByVersions
        .get("lookups")
        .get(currentWorkflowType);
      return versions ? [...versions] : [];
    }
    return currentWorkflowVersions;
  }, [currentWorkflowType, workflowDefByVersions, currentWorkflowVersions]);

  const setWorkflowType = useMemo(
    () => async (workflowType: string) => {
      let workflowVersionsVal: string[] = [];
      let inputParameters: string[] = [];

      if (workflowType !== null) {
        workflowVersionsVal =
          workflowDefByVersions.get("lookups").get(workflowType) || [];
      }

      if (workflowVersionsVal && workflowVersionsVal.length > 0) {
        const latestVersion = _nth(
          workflowVersionsVal,
          workflowVersionsVal.length - 1,
        );
        if (latestVersion !== null) {
          const def = await fetchWithContext(
            `/metadata/workflow/${encodeURIComponent(
              workflowType ? workflowType : currentWorkflowType || "",
            )}?version=${latestVersion}`,
            fetchContext,
          );
          inputParameters = def?.inputParameters || [];
        }
      }

      return {
        workflowVersions: [...workflowVersionsVal],
        workflowInputTemplate: getTemplateFromInputParams(inputParameters)
          ? getTemplateFromInputParams(inputParameters)
          : agentNames.includes(workflowType)
            ? '{\n  "prompt": ""\n}'
            : currentWorkflowInputTemplate,
      };
    },
    [
      workflowDefByVersions,
      currentWorkflowType,
      currentWorkflowInputTemplate,
      agentNames,
      fetchContext,
    ],
  );

  const setWorkflowVersion = useMemo(
    () => async (workflowVersion: string | null, workflowType: string | null) => {
      let inputParameters: string[] = [];

      if (workflowVersion !== null) {
        const latestVersion = _nth(
          currentWorkflowVersions,
          currentWorkflowVersions.length - 1,
        );
        const requiredWorkflowVersion =
          workflowVersion === "Latest version"
            ? latestVersion
            : workflowVersion;
        if (requiredWorkflowVersion) {
          const def = await fetchWithContext(
            `/metadata/workflow/${encodeURIComponent(
              workflowType ? workflowType : currentWorkflowType || "",
            )}?version=${requiredWorkflowVersion}`,
            fetchContext,
          );
          inputParameters = def?.inputParameters || [];
        }
      }

      return {
        workflowInputTemplate: getTemplateFromInputParams(inputParameters)
          ? getTemplateFromInputParams(inputParameters)
          : currentWorkflowInputTemplate,
      };
    },
    [
      workflowDefByVersions,
      currentWorkflowType,
      currentWorkflowVersions,
      currentWorkflowInputTemplate,
      fetchContext,
    ],
  );

  return {
    workflowNames,
    workflowVersions,
    workflowInputTemplate: currentWorkflowInputTemplate,
    setWorkflowType,
    setWorkflowVersion,
  };
}
