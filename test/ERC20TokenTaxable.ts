import { expect } from "chai";
import { ethers } from "hardhat";
import { Signer } from "ethers";


import {
    Factory,
    Indexer,
    ERC20Template,
    ERC20Template__factory,
} from "../typechain-types";

describe.only("ERC20 Token", function () {
    let owner: Signer;
    let tokenCreator: Signer;
    let receiver: Signer;
    let receiver2: Signer;
    let taxReceiver: Signer;
    let factory: Factory;
    let indexer: Indexer;
    let tokenContract: ERC20Template;
    let ownerAddress: string;
    let tokenCreatorAddress: string;
    let taxReceiverAddress: string;
    let receiverAddress: string;
    let receiver2Address: string;
    let indexerAddress: string;
    let tokenAddress: string;
    let factoryAddress: string;
    const random = "MyToken"
    const salt =  ethers.solidityPackedKeccak256(['string'], [random]);
    const tokenName = "MyToken";
    const tokenSymbol = "MTK";
    const initialSupply = 1000000; /// 1.000.000 tokens
    const tax = 10; /// 10% tax

    beforeEach(async function () {
        [owner, tokenCreator, taxReceiver, receiver, receiver2] = await ethers.getSigners();
        ownerAddress = await owner.getAddress();
        tokenCreatorAddress = await tokenCreator.getAddress();
        taxReceiverAddress = await taxReceiver.getAddress();
        receiverAddress = await receiver.getAddress();
        receiver2Address = await receiver2.getAddress();

        const Indexer = await ethers.getContractFactory("Indexer");
        indexer = await Indexer.deploy();
        indexerAddress = await indexer.getAddress();
        const Factory = await ethers.getContractFactory("Factory");
        factory = await Factory.deploy(indexerAddress);
        factoryAddress = await factory.getAddress();
        await indexer.setAuthorizedOperator(factoryAddress, true);
        // Deploy ERC20 Template
        const abiCoder  = ethers.AbiCoder.defaultAbiCoder();
        const ERC20Token = ERC20Template__factory.bytecode;
        
        const ERC20ByteCodeWithArgs = 
                ERC20Token + 
                abiCoder.encode([
                    "string", 
                    "string",
                    "address",
                    "address",
                    "uint256",
                    "uint256"
                ], [
                    tokenName,
                    tokenSymbol, 
                    tokenCreatorAddress,
                    taxReceiverAddress,
                    initialSupply,
                    tax
                ]).slice(2);
        await factory.deployContract(salt, tokenCreatorAddress, ERC20ByteCodeWithArgs, "ERC20");
        tokenAddress = ethers.getCreate2Address(factoryAddress, salt, ethers.solidityPackedKeccak256(["bytes"] , [ERC20ByteCodeWithArgs]));
        const ERC20Mock = await ethers.getContractFactory("ERC20Mock");
        tokenContract = ERC20Mock.attach(tokenAddress) as ERC20Template;
    });
    it("should have the correct owner", async function () {
        const regiteredOwnerAddress = await tokenContract.owner();
        expect(regiteredOwnerAddress).to.be.equal(tokenCreatorAddress);
    });
    it("should have the correct balance", async function () {
        const balance = await tokenContract.balanceOf(tokenCreatorAddress);
        expect(balance).to.be.equal(ethers.parseEther("1000000"));
    });
    describe("Tax on Transfer", function () {
        it("should charge the correct tax", async function () {
            const amount = 100 * 10 ** 18; /// 1000 tokens
            await tokenContract.connect(tokenCreator).transfer(receiverAddress, ethers.parseEther("1000"));
            const balance = await tokenContract.balanceOf(receiverAddress);
            expect(balance).to.be.equal(ethers.parseEther("1000"));
            await tokenContract.connect(receiver).transfer(receiver2Address, ethers.parseEther("100"));
            const balance2 = await tokenContract.balanceOf(receiver2Address);
            console.log("balance A", balance.toString());
            const taxAmount = amount * tax / 100;
            const finalBalance = amount - taxAmount;
            console.log("balance B", finalBalance.toString());
            expect(balance2).to.be.equal(finalBalance.toString());
        });
    });
});