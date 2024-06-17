import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export const IndexerLauncher =  buildModule("IndexerLauncher", (m) => {
    const indexer = m.contract("Indexer");
    return { indexer };
  });