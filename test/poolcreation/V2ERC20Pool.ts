import * as dotenv from "dotenv";
import { expect } from "chai";
import { ethers } from "hardhat";
import { Signer } from "ethers";


import {
    ERC20TokenFactory,
    Indexer,
    Payments,
    ERC20Mock,
    ERC20Mock__factory,
    ERC20PoolFactoryV2,
    USDT
} from "../../typechain-types";
dotenv.config();
describe("Pool", function () {
    let owner: Signer;
    let tokenCreator: Signer;
    let factory: ERC20TokenFactory;
    let poolFactory: ERC20PoolFactoryV2;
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
    
    const router =  process.env.V2_ROUTER_CONTRACT_ADDRESS_SEPOLIA ?? "";
    const v2Factory = process.env.V2_FACTORY_CONTRACT_ADDRESS_SEPOLIA ?? "";
    /// 10 addresses

    const serviceName = "ERC20CreationFee";
    const poolServiceName = "ERC20PoolFactoryFee";
    const projectName = "MyProject2024!";
    let serviceNameId: string;
    let poolServiceNameId: string;
    let projectId:string;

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
        const poolCreatorFactory = await ethers.getContractFactory("ERC20PoolFactoryV2");
        poolFactory = await poolCreatorFactory.deploy(router, v2Factory, paymentsAddress, poolServiceName);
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
        
    });
    
    it.only("Should create a pool paying for the service", async function () {

        const token0Amount = ethers.parseEther("100");
        const token1Amount = ethers.parseEther("0.1");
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
        await poolFactory.connect(tokenCreator).createPool(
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
        /*
        const poolAddress = await poolFactory.getPair(
            poolOptions.token0,
            poolOptions.token1,
        );
        expect(poolAddress).not.to.be.undefined;
        expect(poolAddress).not.to.be.empty;
        */        
    });
    /*
    it("shoukd create a pool and get able to retrieve the deposits", async function () {
        const token0Amount = ethers.parseEther("1000");
        const token1Amount = ethers.parseEther("1000");
        await tokenContract.connect(tokenCreator).approve(poolFactoryAddress, token0Amount);
        await USDT.connect(tokenCreator).approve(poolFactoryAddress, token1Amount);
        
        const poolOptions = {
            token0: tokenAddress,
            token1: USDTAddress,
            amount0: token0Amount,
            amount1: token1Amount,
            fee: 100,
            projectId: projectId
        }
        
        await poolFactory.connect(tokenCreator).createAndMintNewPosition(
            poolOptions.token0,
            poolOptions.token1,
            poolOptions.amount0,
            poolOptions.amount1,
            poolOptions.fee,
            poolOptions.projectId, 
            {value: ethers.parseEther("0.1")}
        );
        const depositTokens = await poolFactory.getUserDeposits(tokenCreatorAddress);
        expect(depositTokens.length).not.equal(0);
    });

    it("shoukd create a pool and get able to receive the token", async function () {
        const token0Amount = ethers.parseEther("1000");
        const token1Amount = ethers.parseEther("1000");
        await tokenContract.connect(tokenCreator).approve(poolFactoryAddress, token0Amount);
        await USDT.connect(tokenCreator).approve(poolFactoryAddress, token1Amount);
        
        const poolOptions = {
            token0: tokenAddress,
            token1: USDTAddress,
            amount0: token0Amount,
            amount1: token1Amount,
            fee: 100,
            projectId: projectId
        }
        
        await poolFactory.connect(tokenCreator).createAndMintNewPosition(
            poolOptions.token0,
            poolOptions.token1,
            poolOptions.amount0,
            poolOptions.amount1,
            poolOptions.fee,
            poolOptions.projectId, 
            {value: ethers.parseEther("0.1")}
        );
        const depositTokens = await poolFactory.getUserDeposits(tokenCreatorAddress);
        expect(depositTokens.length).not.equal(0);
        const token = depositTokens[0];
        const tx = poolFactory.connect(tokenCreator).retrieveNFT(token);
        expect(await tx).to.not.reverted;
    });
    */
    
});