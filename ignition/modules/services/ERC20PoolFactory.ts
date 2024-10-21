import hre from "hardhat";
const networkName = hre.network.name
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { ethers } from "ethers";
import { PaymentsLauncher } from "../marketplace/Payments";

export const ERC20PoolFactoryLauncher = buildModule("ERC20PoolFactoryLauncher", (m) => {
    const serviceName = "ERC20PoolFactory";
    const serviceNameId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);
    const nonfungiblePositionManager = networkName+"_nonfungiblePositionManager" as string;
    const v3Factory = networkName+"_v3Factory" as string;

    const { payments } = m.useModule(PaymentsLauncher);
    m.call(payments, "addService", [serviceNameId, m.getParameter(networkName)]);
    m.call(payments, "setService", [serviceNameId, true]);
    const ERC20PoolFactory = m.contract(
        "ERC20PoolFactory",
        [
            m.getParameter(nonfungiblePositionManager),
            m.getParameter(v3Factory),
            payments,
            serviceName
        ]
    );
    
    return { ERC20PoolFactory };
});