import { ethers } from "hardhat";
import { ERC20PoolFactory, USDT, ERC20Template } from "../typechain-types";
const contractAddress = "0xc99b3437A7b3baaE5076fdf33e5D02bC5548e01C";

let pool: ERC20PoolFactory;
let mytToken:ERC20Template;
let erc20USDT: USDT;
async function main() {
    const poolFacotry = await ethers.getContractFactory("ERC20PoolFactory");
    pool = poolFacotry.attach(contractAddress) as ERC20PoolFactory;

    const myTokenFactory = await ethers.getContractFactory("ERC20Template");
    mytToken = myTokenFactory.attach("0xFcAFd388D757D5eeCE35B1E41927Bf0E69771B81") as ERC20Template;
    
    const usdtFactory = await ethers.getContractFactory("USDT");
    erc20USDT = usdtFactory.attach("0x91a249852a27B95A122F6d019FA3AA96729A80d0") as USDT;

    const tx1 = await mytToken.approve(contractAddress, ethers.parseEther("1000"));
    const tx2 = await erc20USDT.approve(contractAddress, ethers.parseEther("1000"));

    console.log('my token approval', tx1);
    console.log('usdt approval', tx2);

}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});