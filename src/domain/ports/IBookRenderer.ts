import { WrapCoverSpec } from "../comic/printProduction";
import { MasterPlan, ProjectConfig, VolumeMetadata } from "../comic/types";

export interface WrapCoverRenderInput {
  spec: WrapCoverSpec;
  seriesTitle: string;
  volumeTitle: string;
  issueBadge: string;
  publisherBadge: string;
  frontImage?: string;
  backImage?: string;
  backBlurb?: string;
  backPoem?: { hemistich1: string; hemistich2: string };
  isbn?: string;
  showGuides?: boolean;
}

export type WrapCoverRenderFn = (params: WrapCoverRenderInput) => string;

export interface IBookRenderer {
  render(
    plan: MasterPlan,
    config: ProjectConfig,
    panelExistsFn: (fileName: string) => boolean,
    bookVolumes?: { volumes: VolumeMetadata[]; activeVolumeSlug: string },
  ): string;
}
