import { MasterPlan, ProjectConfig, VolumeMetadata } from "../comic/types";

export interface IBookRenderer {
  render(
    plan: MasterPlan,
    config: ProjectConfig,
    panelExistsFn: (fileName: string) => boolean,
    bookVolumes?: { volumes: VolumeMetadata[]; activeVolumeSlug: string },
  ): string;
}
