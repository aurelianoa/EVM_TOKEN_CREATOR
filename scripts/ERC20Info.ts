import { ethers } from "hardhat";
import { ERC20Template } from "../typechain-types";
let erc20: ERC20Template;
async function main() {
    

    const contract = await ethers.getContractFactory("ERC20Template");
    erc20 = contract.attach("0x958C21aF80FfE7dBC2FA649B458606ED17e46a8f") as ERC20Template;
    
    const owner = await erc20.owner();
    console.log("Owner: ", owner);
    const name = await erc20.name();
    console.log("Name: ", name);
    const symbol = await erc20.symbol();
    console.log("Symbol: ", symbol);
    const totalSupply = await erc20.totalSupply();
    console.log("Total Supply: ", totalSupply.toString());
    const taxAddress = await erc20.taxAddress();
    console.log("taxAddress: ", taxAddress);
    const taxFee = await erc20.taxFee();
    console.log("taxFee: ", taxFee);
    const isAirdrop = await erc20.isAirdrop();
    console.log("isAirdrop: ", isAirdrop);
}

// We recommend this pattern to be able to use async/await everywhere
// and properly handle errors.
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});