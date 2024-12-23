import hre from "hardhat";
const networkName = hre.network.name
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { PaymentsLauncher } from "../marketplace/Payments";

export const ERC20PoolFactoryV2Launcher = buildModule("ERC20PoolFactoryV2Launcher", (m) => {
    const serviceName = "ERC20PoolFactory";
    const router = networkName+"_router" as string;
    const factory = networkName+"_factory" as string;

    const { payments } = m.useModule(PaymentsLauncher);

    const ERC20PoolFactoryV2 = m.contract(
        "ERC20PoolFactory",
        [
            m.getParameter(router),
            m.getParameter(factory),
            payments,
            serviceName
        ]
    );
    
    return { ERC20PoolFactoryV2 };
});