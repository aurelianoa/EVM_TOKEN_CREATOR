import * as dotenv from "dotenv";
import { ethers } from "hardhat";
import { ethers as Ethers, Addressable, Signer } from "ethers";
import { ERC20MockNoArgs, USDT } from "../typechain-types";
import routerABI from "./abi/router.json";
import factoryABI from "./abi/factory.json";
dotenv.config();
let erc20: ERC20MockNoArgs;
let usdt: USDT;
let erc20Address: string | Addressable;
let usdtAddress: string | Addressable;
let signer: Signer;
let signerAddress: string;

const erc20DeployedAddress = '0xb0cFaBDC78d08d4D5022AaECFAB97cB9FE13b6fC';
const usdtDeployedAddress = '0x2A2A5375c88c9d68003433DEd1385c763FB05431';

const routerAddress = process.env.V2_ROUTER_CONTRACT_ADDRESS_SEPOLIA ?? "";
const factoryAddress = process.env.V2_FACTORY_CONTRACT_ADDRESS_SEPOLIA ?? "";

const poolAbi = [
    "function token0() external view returns (address)",
    "function token1() external view returns (address)"
]
async function main() {
    [ signer ] = await ethers.getSigners();
    signerAddress = await signer.getAddress();
    
    /// deploy erc20
    
    erc20 = await ethers.deployContract("ERC20MockNoArgs");
    await erc20.waitForDeployment();
    console.log('ERC20 deployed at', erc20.target);
    erc20Address = erc20.target;
    
    //erc20 = await ethers.getContractAt("ERC20MockNoArgs", erc20DeployedAddress);

    /// deploy usdt
    
    usdt = await ethers.deployContract("USDT");
    await usdt.waitForDeployment();
    console.log('USDT deployed at', usdt.target);
    usdtAddress = usdt.target;
    
    //usdt = await ethers.getContractAt("USDT", usdtDeployedAddress);

    const router = new Ethers.Contract(routerAddress, routerABI, signer);
    const factory = new Ethers.Contract(factoryAddress, factoryABI, signer);

    const token0Amount = ethers.parseEther("10");
    const token1Amount = ethers.parseEther("1");
    await erc20.approve(routerAddress, token0Amount);
    await usdt.approve(routerAddress, token1Amount);
    
    const poolOptions = {
        token0: erc20Address,
        token1: usdtAddress,
        amount0: token0Amount,
        amount1: token1Amount,
        amount1Min: ethers.parseEther("1"),
        amount2Min: ethers.parseEther("1"),
        to: signerAddress
    }
    const blockTimestamp = (await ethers.provider.getBlock('latest'))?.timestamp;
    console.log('blockTimestamp', blockTimestamp);
    const timeout = (blockTimestamp ?? 0 ) * 2;
    const tx: void | Ethers.TransactionResponse = await router.addLiquidity(
        poolOptions.token0,
        poolOptions.token1,
        poolOptions.amount0,
        poolOptions.amount1,
        poolOptions.amount1Min,
        poolOptions.amount2Min,
        poolOptions.to,
        timeout,
    ).catch((error) => {
        console.error(error);
    });

    const result: Ethers.TransactionReceipt | null | undefined = await tx?.wait();
    if(result && result.status === 1) {
        console.log(`Tx: `,result.blockHash);
        const poolAddress = await factory.getPair(poolOptions.token0, poolOptions.token1);
        console.log(`Pool address: `, poolAddress);
        const pool = new Ethers.Contract(poolAddress, poolAbi, signer);
        const token0 = await pool.token0();
        const token1 = await pool.token1();
        console.log(`Token0: `, token0);
        console.log(`Token1: `, token1);
    } else {
        console.log(`tx failed`);
    }

}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});