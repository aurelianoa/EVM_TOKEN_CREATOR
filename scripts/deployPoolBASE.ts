import * as dotenv from "dotenv";
import hre from "hardhat";
import { ethers } from "hardhat";
const networkName = hre.network.name
dotenv.config();
const nonfungiblePositionManager = networkName == 'base' ? 
    process.env.BASE_NONFUNGIBLEPOSITION_MANAGER_CONTRACT:
    process.env.BASE_NONFUNGIBLEPOSITION_MANAGER_CONTRACT_SEPOLIA;
const v3Factory = networkName == 'base' ? 
    process.env.BASE_V3_FACTORY_CONTRACT_ADDRESS_MAINNET:
    process.env.BASE_V3_FACTORY_CONTRACT_ADDRESS_SEPOLIA;

const paymentsAddress = networkName == 'base' ? "0xD5765b5d565227A27dD7C96B32b2600958c9cE9c" : "0x249Ff841CaEAc895519ECf66EEd9265Bf0946bAe"; ///BASE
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