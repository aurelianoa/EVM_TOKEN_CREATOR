import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { ERC20TokenFactoryLauncher } from "./services/ERC20TokenFactory";
import { ERC20AntiBotLauncher } from "./services/ERC20AntiBot";
import { ERC20AntiWhaleLauncher } from "./services/ERC20AntiWhale";
import { ERC20TokenMultiSenderLauncher } from "./services/ERC20TokenMultiSender";

export default buildModule("Gamba", (m) => {
    const { ERC20TokenFactory } = m.useModule(ERC20TokenFactoryLauncher);
    const { ERC20AntiBot } = m.useModule(ERC20AntiBotLauncher);
    const { ERC20AntiWhale } = m.useModule(ERC20AntiWhaleLauncher);
    const { ERC20TokenMultiSender } = m.useModule(ERC20TokenMultiSenderLauncher);

    return { ERC20TokenFactory, ERC20AntiBot, ERC20AntiWhale, ERC20TokenMultiSender }
})