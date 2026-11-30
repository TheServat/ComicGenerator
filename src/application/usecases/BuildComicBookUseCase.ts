import { MasterPlan } from "../../domain/comic/types";
import { IBookRenderer } from "../../domain/ports/IBookRenderer";
import { IComicRepository } from "../../domain/ports/IComicRepository";

export class BuildComicBookUseCase {
  constructor(
    private readonly repo: IComicRepository,
    private readonly renderer: IBookRenderer,
  ) {}

  execute(plan?: MasterPlan): string {
    const targetPlan = plan || this.repo.loadMasterPlan();
    if (!targetPlan) {
      throw new Error("Master plan not found. Generate the comic plan first.");
    }

    const config = this.repo.loadProjectConfig();
    const { bookSlug, volumeSlug } = this.repo.getActiveSelection();
    const books = this.repo.listBooks();
    const activeBook = books.find((b) => b.book.slug === bookSlug);

    const html = this.renderer.render(
      targetPlan,
      config,
      (fileName) => this.repo.panelExists(fileName),
      activeBook ? { volumes: activeBook.volumes, activeVolumeSlug: volumeSlug } : undefined,
    );
    return this.repo.saveHtmlBook(config.outputHtmlName, html);
  }
}
