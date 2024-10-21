import hre from "hardhat";
const networkName = hre.network.name
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { ethers } from "ethers";
import { IndexerLauncher } from "../marketplace/Indexer";
import { PaymentsLauncher } from "../marketplace/Payments";

export const ERC20AntiBotLauncher = buildModule("ERC20AntiBotLauncher", (m) => {
    const serviceName = "ERC20AntiBot";
    const serviceNameId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);
    const { indexer } = m.useModule(IndexerLauncher);
    const { payments } = m.useModule(PaymentsLauncher);
    m.call(payments, "addService", [serviceNameId, m.getParameter(networkName)]);
    m.call(payments, "setService", [serviceNameId, true]);
    const ERC20AntiBot = m.contract("ERC20AntiBot", [indexer, payments, serviceName]);
    
    return { ERC20AntiBot };
});