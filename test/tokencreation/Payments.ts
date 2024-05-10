import { expect } from "chai";
import { ethers } from "hardhat";
import { Signer } from "ethers";


import {
    ERC20TokenFactory,
    Indexer,
    Payments,
    ERC20Mock,
    ERC20Mock__factory,
    ERC20MockNoArgs__factory
} from "../../typechain-types";

describe.only("Payments", function () {
    let owner: Signer;
    let tokenCreator: Signer;
    let factory: ERC20TokenFactory;
    let indexer: Indexer;
    let payments: Payments;
    let tokenContract: ERC20Mock;
    let tokenCreattor: Signer;
    let ownerAddress: string;
    let tokenCreatorAddress: string;
    let indexerAddress: string;
    let tokenAddress: string;
    let factoryAddress: string;
    let paymentsAddress: string;
    const serviceName = "ERC20CreationFee";

    beforeEach(async function () {
        [owner, tokenCreator] = await ethers.getSigners();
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
        const serviceId =  ethers.solidityPackedKeccak256(['string'], [serviceName]);
        await payments.addService(serviceId, ethers.parseEther("0.1"));
        await payments.setService(serviceId, true);
    });

    describe("Deploy ERC20 paying a fee", function () {
        it("Should deploy the contract paying a fee", async function () {
            const random = "MyProject2024!"
            const salt =  ethers.solidityPackedKeccak256(['string'], [random]);
            const ERC20ByteCode = ERC20MockNoArgs__factory.bytecode;
            await factory.connect(tokenCreator).deployContractAndPay(salt, tokenCreatorAddress, ERC20ByteCode, "ERC20", {value: ethers.parseEther("0.1")});
            expect(await ethers.provider.getBalance(paymentsAddress)).to.be.equal(ethers.parseEther("0.1"));
        });
    });
});