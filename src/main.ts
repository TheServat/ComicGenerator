import * as dotenv from "dotenv";
import { BuildComicBookUseCase } from "./application/usecases/BuildComicBookUseCase";
import { BuildWrapCoverUseCase } from "./application/usecases/BuildWrapCoverUseCase";
import { ExportFlowBundleUseCase } from "./application/usecases/ExportFlowBundleUseCase";
import { ExportPdfUseCase } from "./application/usecases/ExportPdfUseCase";
import { GenerateComicPlanUseCase } from "./application/usecases/GenerateComicPlanUseCase";
import { GeneratePanelsUseCase } from "./application/usecases/GeneratePanelsUseCase";
import { GetProjectStatusUseCase } from "./application/usecases/GetProjectStatusUseCase";
import { GeminiClient } from "./infrastructure/gemini/GeminiClient";
import { GeminiComicPlanner } from "./infrastructure/gemini/GeminiComicPlanner";
import { GeminiImageGenerator } from "./infrastructure/gemini/GeminiImageGenerator";
import { PuppeteerPdfExporter } from "./infrastructure/pdf/PuppeteerPdfExporter";
import { FileSystemComicRepository } from "./infrastructure/persistence/FileSystemComicRepository";
import { ComicHtmlRenderer } from "./infrastructure/renderer/ComicHtmlRenderer";
import { renderWrapCoverHtml } from "./infrastructure/renderer/WrapCoverRenderer";
import { BlessedTuiApp } from "./presentation/cli/BlessedTuiApp";
import { CliApp } from "./presentation/cli/CliApp";
import { WebApiServer } from "./presentation/web/WebApiServer";

dotenv.config();

async function bootstrap() {
  const args = process.argv.slice(2);
  let tui: BlessedTuiApp | null = null;
  const log = (msg: string) => {
    if (tui) tui.log(msg);
    else console.log(`  ${msg}`);
  };

  const repo = new FileSystemComicRepository(process.cwd());
  repo.ensureInitialized();
  const geminiClient = new GeminiClient();
  const planner = new GeminiComicPlanner(geminiClient, log);
  const imageGen = new GeminiImageGenerator(geminiClient, log);
  const renderer = new ComicHtmlRenderer();
  const buildBook = new BuildComicBookUseCase(repo, renderer);
  const pdfExporter = new PuppeteerPdfExporter();

  const deps = {
    repo,
    getStatus: new GetProjectStatusUseCase(repo),
    generatePlan: new GenerateComicPlanUseCase(repo, planner, log),
    exportFlow: new ExportFlowBundleUseCase(repo),
    buildBook,
    buildWrapCover: new BuildWrapCoverUseCase(repo, renderWrapCoverHtml),
    generatePanels: new GeneratePanelsUseCase(repo, imageGen, log),
    exportPdf: new ExportPdfUseCase(repo, buildBook, pdfExporter),
  };

  if (args[0] === "--web") {
    const port = Number(args[1]) || 4170;
    const server = new WebApiServer(deps);
    await server.start(port);
    return;
  }

  if (args.length === 0 && process.stdout.isTTY) {
    tui = new BlessedTuiApp(deps);
    await tui.start();
    return;
  }

  const app = new CliApp(deps);
  await app.run(args);
}

bootstrap().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
