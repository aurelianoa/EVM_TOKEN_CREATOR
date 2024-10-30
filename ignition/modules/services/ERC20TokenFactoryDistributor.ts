import hre from "hardhat";
const networkName = hre.network.name
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { ethers } from "ethers";
import { IndexerLauncher } from "../marketplace/Indexer";
import { PaymentsLauncher } from "../marketplace/Payments";

export const ERC20TokenFactoryDistributorLauncher = buildModule("ERC20TokenFactoryDistributorLauncher", (m) => {
    const serviceName = "ERC20CreationDistributorFee";
    const serviceNameId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);

    const { indexer } = m.useModule(IndexerLauncher);
    const { payments } = m.useModule(PaymentsLauncher);
    m.call(payments, "addService", [serviceNameId, m.getParameter(networkName)]);
    m.call(payments, "setService", [serviceNameId, true]);
    
    const ERC20TokenFactoryDistributor = m.contract("ERC20TokenFactoryDistributor", [indexer, payments, serviceName]);
    
    m.call(indexer, "setAuthorizedOperator", [ERC20TokenFactoryDistributor, true]);
    return { ERC20TokenFactoryDistributor };
});