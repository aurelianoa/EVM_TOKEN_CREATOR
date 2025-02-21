import hre from "hardhat";
const networkName = hre.network.name
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { PaymentsLauncher } from "../marketplace/Payments";

export const ERC20PoolFactoryPSLauncher = buildModule("ERC20PoolFactoryPSLauncher", (m) => {
    const serviceName = "ERC20PoolFactory";
    const poolManager = networkName+"_poolManager" as string;
    const positionManager = networkName+"_positionManager" as string;
    const permit2 = networkName+"_permit2" as string;

    const { payments } = m.useModule(PaymentsLauncher);

    const ERC20PoolFactoryPS = m.contract(
        "ERC20PoolFactoryPS",
        [
            m.getParameter(poolManager),
            m.getParameter(positionManager),
            m.getParameter(permit2),
            payments,
            serviceName
        ],
        { id: "ERC20PoolFactoryPSV1" }
    );
    
    return { ERC20PoolFactoryPS };
});