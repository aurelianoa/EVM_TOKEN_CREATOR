import * as dotenv from "dotenv";
import hre from "hardhat";
import { ethers } from "hardhat";
const networkName = hre.network.name
dotenv.config();
const nonfungiblePositionManager = networkName == 'mainnet' ? 
    process.env.NONFUNGIBLEPOSITION_MANAGER_CONTRACT:
    process.env.NONFUNGIBLEPOSITION_MANAGER_CONTRACT_SEPOLIA;
const v3Factory = networkName == 'mainnet' ? 
    process.env.V3_FACTORY_CONTRACT_ADDRESS_MAINNET:
    process.env.V3_FACTORY_CONTRACT_ADDRESS_SEPOLIA;

const paymentsAddress = networkName == 'mainnet' ? "0xD5765b5d565227A27dD7C96B32b2600958c9cE9c" : "0xeE6017869F117aC037f8F4b213BA95442BC877b3";
async function main() {
    const pool = await ethers.deployContract("ERC20PoolFactory", [nonfungiblePositionManager, v3Factory, paymentsAddress, "ERC20PoolFactory"]);

    await pool.waitForDeployment();

    console.log(
        `Pool Factory with deployed to ${pool.target}`
    );
}


// We recommend this pattern to be able to use async/await everywhere
// and properly handle errors.
main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });