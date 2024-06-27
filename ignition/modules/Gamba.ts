import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { ERC20TokenFactoryLauncher } from "./services/ERC20TokenFactory"
import { ERC20AntiBotLauncher } from "./services/ERC20AntiBot"
import { ERC20AntiWhaleLauncher } from "./services/ERC20AntiWhale"

export default buildModule("Gamba", (m) => {
    const { ERC20TokenFactory } = m.useModule(ERC20TokenFactoryLauncher);
    const { ERC20AntiBot } = m.useModule(ERC20AntiBotLauncher);
    const { ERC20AntiWhale } = m.useModule(ERC20AntiWhaleLauncher);

    return { ERC20TokenFactory, ERC20AntiBot, ERC20AntiWhale }
})