import * as dotenv from "dotenv";
import { BuildComicBookUseCase } from "./application/usecases/BuildComicBookUseCase";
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
import { CliApp } from "./presentation/cli/CliApp";

dotenv.config();

async function bootstrap() {
  const log = (msg: string) => console.log(`  ${msg}`);
  const repo = new FileSystemComicRepository(process.cwd());
  repo.ensureInitialized();
  const geminiClient = new GeminiClient();
  const planner = new GeminiComicPlanner(geminiClient, log);
  const imageGen = new GeminiImageGenerator(geminiClient, log);
  const renderer = new ComicHtmlRenderer();
  const buildBook = new BuildComicBookUseCase(repo, renderer);
  const pdfExporter = new PuppeteerPdfExporter();

  const app = new CliApp({
    repo,
    getStatus: new GetProjectStatusUseCase(repo),
    generatePlan: new GenerateComicPlanUseCase(repo, planner, log),
    exportFlow: new ExportFlowBundleUseCase(repo),
    buildBook,
    generatePanels: new GeneratePanelsUseCase(repo, imageGen, log),
    exportPdf: new ExportPdfUseCase(repo, buildBook, pdfExporter),
  });

  await app.run(process.argv.slice(2));
}

bootstrap().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
