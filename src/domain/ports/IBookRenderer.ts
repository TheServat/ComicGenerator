import { MasterPlan, ProjectConfig } from "../comic/types";

export interface IBookRenderer {
  render(
    plan: MasterPlan,
    config: ProjectConfig,
    panelExistsFn: (fileName: string) => boolean,
  ): string;
}
