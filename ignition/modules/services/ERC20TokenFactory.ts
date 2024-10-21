import hre from "hardhat";
const networkName = hre.network.name
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { ethers } from "ethers";
import { IndexerLauncher } from "../marketplace/Indexer";
import { PaymentsLauncher } from "../marketplace/Payments";

export const ERC20TokenFactoryLauncher = buildModule("ERC20TokenFactoryLauncher", (m) => {
    const serviceName = "ERC20CreationFee";
    const serviceNameId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);

    const { indexer } = m.useModule(IndexerLauncher);
    const { payments } = m.useModule(PaymentsLauncher);
    m.call(payments, "addService", [serviceNameId, m.getParameter(networkName)]);
    m.call(payments, "setService", [serviceNameId, true]);
    
    const ERC20TokenFactory = m.contract("ERC20TokenFactory", [indexer, payments, serviceName]);
    
    m.call(indexer, "setAuthorizedOperator", [ERC20TokenFactory, true]);
    return { ERC20TokenFactory };
});