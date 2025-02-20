import * as dotenv from "dotenv";
import { expect } from "chai";
import { ethers } from "hardhat";
import { Signer, ethers as Ethers } from "ethers";
import psPoolManagerAbi from "../../built-contracts/abis/psPoolManagerAbi.json";
import psPositionManagerAbi from "../../built-contracts/abis/psPositionManagerAbi.json";
import psVaultAbi from "../../built-contracts/abis/psVaultAbi.json";
import type { DecodedError } from 'ethers-decode-error';
import { ErrorDecoder } from 'ethers-decode-error';

import {
    ERC20TokenFactory,
    Indexer,
    Payments,
    ERC20Mock,
    ERC20Mock__factory,
    ERC20PoolFactoryPS,
    USDT
} from "../../typechain-types";

dotenv.config();

describe.only("Pool BNB Pancake Swap", function () {
    let owner: Signer;
    let tokenCreator: Signer;
    let factory: ERC20TokenFactory;
    let poolFactory: ERC20PoolFactoryPS;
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

    const poolManager = process.env.BNB_TEST_PS_POOL_MANAGER_CONTRACT_ADDRESS ?? "";
    const positionManager = process.env.BNB_TEST_PS_POSITION_MANAGER_CONTRACT_ADDRESS ?? "";
    const permit2 = process.env.BNB_TEST_PS_PERMIT2_CONTRACT_ADDRESS ?? "";
    const universalRouter = process.env.BNB_TEST_PS_UNIVERSAL_ROUTER_CONTRACT_ADDRESS ?? "";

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
      const poolCreatorFactory = await ethers.getContractFactory("ERC20PoolFactoryPS");
      poolFactory = await poolCreatorFactory.deploy(poolManager, positionManager, permit2, paymentsAddress, poolServiceName);
      poolFactoryAddress = await poolFactory.getAddress();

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
    it("should interact with the poolManager contract", async function () {
      console.log("poolManager", poolManager);
      const poolManagerContract = new Ethers.Contract(poolManager, psPoolManagerAbi, owner);
      const poolManagerOwner = await poolManagerContract.owner();
      expect(poolManagerOwner).to.be.equal("0x42571B8414c68B63A2729146CE93F23639d25399");
    });
    it("Should create a pool paying for the service", async function () {
      const errorDecoder = ErrorDecoder.create([psPoolManagerAbi, psPositionManagerAbi, psVaultAbi]);
      const token0Amount = ethers.parseEther("100");
      const token1Amount = ethers.parseEther("1");
      await tokenContract.connect(tokenCreator).approve(poolFactoryAddress, token0Amount);
      await USDT.connect(tokenCreator).approve(poolFactoryAddress, token1Amount);

      const poolOptions = {
        token0: tokenAddress,
        token1: USDTAddress,
        amount0: token0Amount,
        amount1: token1Amount,
        to: tokenCreatorAddress,
        projectId: projectId
      };
      try {

        const tx = poolFactory.connect(tokenCreator).createPool(
          poolOptions.token0,
          poolOptions.token1,
          poolOptions.amount0,
          poolOptions.amount1,
          poolOptions.to,
          poolOptions.projectId, 
          {value: ethers.parseEther("0.1")}
        );
        expect(await tx).to.not.reverted;

      } catch (error) {
        console.log('error', error);
        const decodedError: DecodedError = await errorDecoder.decode(error);
        console.log(`Revert reason: ${decodedError.reason}`);
        throw decodedError ? {message: decodedError.reason} : error;
      }
      
    });
    it("Should calculate poolId", async function () {
      const poolOptions = {
        token0: tokenAddress,
        token1: USDTAddress,
        amount0: ethers.parseEther("100"),
        amount1: ethers.parseEther("1"),
        to: tokenCreatorAddress,
        projectId: projectId
      };
      const poolId = await poolFactory.poolId(poolOptions.token0, poolOptions.token1);
      console.log('poolId', poolId);
    });
});