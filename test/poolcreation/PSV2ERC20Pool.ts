import * as dotenv from "dotenv";
import { expect } from "chai";
import { ethers } from "hardhat";
import { Signer, ethers as Ethers } from "ethers";
import factoryABI from "../../scripts/abi/factory.json";
import routerABI from "../../scripts/abi/router.json";
import {
    ERC20TokenFactory,
    Indexer,
    Payments,
    ERC20Mock,
    ERC20Mock__factory,
    ERC20PoolFactoryPSV2,
    USDT
} from "../../typechain-types";
dotenv.config();

describe.only("Pool PS V2", function () {
    let owner: Signer;
    let tokenCreator: Signer;
    let factory: ERC20TokenFactory;
    let poolFactory: ERC20PoolFactoryPSV2;
    let indexer: Indexer;
    let payments: Payments;
    let tokenContract: ERC20Mock;
    let ownerAddress: string;
    let tokenCreatorAddress: string;
    let indexerAddress: string;
    let tokenAddress: string;
    let factoryAddress: string;
    let paymentsAddress: string;
    let poolFactoryAddress: string;
    let USDT: USDT;
    let USDTAddress: string;
    let v2Factory: Ethers.Contract;
    let router: Ethers.Contract;
    
    const routerAddress =  process.env.PS_ROUTER_CONTRACT_ADDRESS_BINANCE_TEST ?? "";
    const v2FactoryAddress = process.env.PS_FACTORY_CONTRACT_ADDRESS_BINANCE_TEST ?? "";
    /// 10 addresses

    const serviceName = "ERC20CreationFee";
    const poolServiceName = "ERC20PoolFactoryFee";
    const projectName = "MyProject2024!";
    let serviceNameId: string;
    let poolServiceNameId: string;
    let projectId:string;

    const poolAbi = [
        "function token0() external view returns (address)",
        "function token1() external view returns (address)",
        "function balanceOf(address account) external view returns (uint)",
    ]

    beforeEach(async function () {
        [ owner, tokenCreator ] = await ethers.getSigners();
        ownerAddress = await owner.getAddress();
        tokenCreatorAddress = await tokenCreator.getAddress();

        const Indexer = await ethers.getContractFactory("Indexer");
        indexer = await Indexer.deploy();
        indexerAddress = await indexer.getAddress();
        const paymentsFactory = await ethers.getContractFactory("Payments");
        payments = await paymentsFactory.deploy();
        paymentsAddress = await payments.getAddress();
        const Factory = await ethers.getContractFactory("ERC20TokenFactory");
        factory = await Factory.deploy(indexerAddress, paymentsAddress, serviceName);
        factoryAddress = await factory.getAddress();
        await indexer.setAuthorizedOperator(factoryAddress, true);
        serviceNameId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);
        await payments.addService(serviceNameId, ethers.parseEther("0.1"));
        await payments.setService(serviceNameId, true);
        projectId =  ethers.solidityPackedKeccak256(['string'], [projectName]);
        const abiCoder  = ethers.AbiCoder.defaultAbiCoder();
        const ERC20ByteCodeWithArgs =
            ERC20Mock__factory.bytecode+
            abiCoder.encode(
                ["string", "string", "address"],
                ["MyToken", "MTK", tokenCreatorAddress]
            ).slice(2);
        await factory.connect(tokenCreator).deployContract(projectId, ERC20ByteCodeWithArgs, "ERC20", "MyToken", "MKT", {value: ethers.parseEther("0.1")});
        tokenAddress = ethers.getCreate2Address(factoryAddress, projectId, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCodeWithArgs]));
        const poolCreatorFactory = await ethers.getContractFactory("ERC20PoolFactoryPSV2");
        poolFactory = await poolCreatorFactory.deploy(routerAddress, v2FactoryAddress, paymentsAddress, poolServiceName);
        poolFactoryAddress = await poolFactory.getAddress();
        /// get the receivers addresses from the signers
        
        poolServiceNameId =  ethers.solidityPackedKeccak256(['string'], [poolServiceName]);
        await payments.addService(poolServiceNameId, ethers.parseEther("0.1"));
        await payments.setService(poolServiceNameId, true);
        const tokenContractFactory = await ethers.getContractFactory("ERC20Mock");
        tokenContract = tokenContractFactory.attach(tokenAddress) as ERC20Mock;
        

        /// deploy USDT ERC20
        const USDTFactory = await ethers.getContractFactory("USDT");
        USDT = await USDTFactory.connect(tokenCreator).deploy();
        USDTAddress = await USDT.getAddress();
        v2Factory = new Ethers.Contract(v2FactoryAddress, factoryABI, tokenCreator);
        router = new Ethers.Contract(routerAddress, routerABI, tokenCreator);
        
    });
    
    it.only("Should create a pool paying for the service", async function () {       
        const token0Amount = ethers.parseEther("100");
        const token1Amount = ethers.parseEther("1");
        await tokenContract.connect(tokenCreator).approve(poolFactoryAddress, token0Amount);
        await USDT.connect(tokenCreator).approve(poolFactoryAddress, token1Amount);
        
        const poolOptions = {
            token0: tokenAddress,
            token1: USDTAddress,
            amount0: token0Amount,
            amount1: token1Amount,
            amount1Min: ethers.parseEther("1"),
            amount2Min: ethers.parseEther("0"),
            to: tokenCreatorAddress,
            projectId: projectId
        }
        const blockTimestamp = (await ethers.provider.getBlock('latest'))?.timestamp;
        const timeout = (blockTimestamp ?? 0 ) * 2;
        
        const tx = poolFactory.connect(tokenCreator).createPool(
            poolOptions.token0,
            poolOptions.token1,
            poolOptions.amount0,
            poolOptions.amount1,
            poolOptions.amount1Min,
            poolOptions.amount2Min,
            poolOptions.to,
            timeout,
            poolOptions.projectId, 
            {value: ethers.parseEther("0.1")}
        );
        expect(await tx).to.not.reverted;
        
        const poolAddressFromFactory = await v2Factory.getPair(poolOptions.token0, poolOptions.token1);
        const poolAddressFromERC20PoolFactoryPSV2 = await poolFactory.pairFor(poolOptions.token0, poolOptions.token1);
        expect(poolAddressFromFactory).to.be.equal(poolAddressFromERC20PoolFactoryPSV2);
  
        const pool = new Ethers.Contract(poolAddressFromFactory, poolAbi, tokenCreator);
        const balance0 = await pool.balanceOf(tokenCreatorAddress);
        expect(balance0).to.be.greaterThan(0); 
    });
    it("should create a pool with ETH", async function () {
        const tokenAmount = ethers.parseEther("10000");
        const ethAmount = 1n * 10n ** 16n; //=> 0.01 ETH
        const serviceCost = 1n * 10n ** 17n; //=> 0.1 ETH
        await tokenContract.connect(tokenCreator).approve(poolFactoryAddress, tokenAmount);

        const poolOptions = {
            token: tokenAddress,
            amountTokenDesired: tokenAmount,
            amountTokenMin: ethers.parseEther("100"),
            ethAmount: ethAmount,
            amountETHMin: ethers.parseEther("0.01"),
            to: tokenCreatorAddress,
            projectId: projectId
        }
        const blockTimestamp = (await ethers.provider.getBlock('latest'))?.timestamp;
        const timeout = (blockTimestamp ?? 0 ) * 2;
        const tx = poolFactory.connect(tokenCreator).createPoolWithNativetoken(
            poolOptions.token,
            poolOptions.amountTokenDesired,
            poolOptions.amountTokenMin,
            poolOptions.ethAmount,
            poolOptions.amountETHMin,
            poolOptions.to,
            timeout,
            poolOptions.projectId, 
            {value: ethAmount + serviceCost}
        );
        expect(await tx).to.not.reverted;
        const WETHAddress = await router.WETH();
        const poolAddressFromFactory = await v2Factory.getPair(poolOptions.token, WETHAddress);
        const poolAddressFromERC20PoolFactoryV2 = await poolFactory.pairFor(poolOptions.token, WETHAddress);
        expect(poolAddressFromFactory).to.be.equal(poolAddressFromERC20PoolFactoryV2);
        const pool = new Ethers.Contract(poolAddressFromFactory, poolAbi, tokenCreator);
        const balance0 = await pool.balanceOf(tokenCreatorAddress);
        expect(balance0).to.be.greaterThan(0);
    })
});