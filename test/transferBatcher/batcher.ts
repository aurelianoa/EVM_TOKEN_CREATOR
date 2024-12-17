import * as dotenv from "dotenv";
import { expect } from "chai";
import { ethers } from "hardhat";
import { Signer, TransactionRequest, type AddressLike, type BigNumberish } from "ethers";

import { 
    TransactionBatcher,
    ERC20transferMock,
    ERC20MockNoArgs,
    MultiCall
} from "../../typechain-types";
import { BigNumber } from "tronweb";

async function sendTransaction (
    multicall: MultiCall,
    contractAddress: string, 
    transactions: TransactionRequest[],
    sender: Signer
) {
    const targets: AddressLike[] = []
    const values:BigNumberish[] = []
    const datas:string[] = []
    let from:AddressLike;
    let value: bigint = 0n;
    transactions.map((tx: TransactionRequest) => {
      // console.log(tx)
      targets.push(tx.to || '0x')
      values.push(tx.value || 0n);
      /// sum Bignumberish values
        value += BigInt(tx.value || 0n);
      datas.push(tx.data || '0x');
      if (!from) {
        from = tx.from ?? '0x'
      }
    })
    const data = multicall.interface.encodeFunctionData('multiCall', [targets, datas])
    const tx = {
      data: data,
      to: contractAddress,
      value
    } as TransactionRequest
    return sender.sendTransaction(tx)
}

describe("TransferBatcher", function () {
    let owner: Signer;
    let transferBatcher: TransactionBatcher;
    let erc20Transfer: ERC20transferMock;
    let ownerAddress: string;
    let erc20TransferAddress: string;
    let erc20: ERC20MockNoArgs;
    let erc20Address: string;
    let transferBatcherAddress: string;
    let multiCall: MultiCall;
    let multiCallAddress: string;

    beforeEach(async function () {
        [owner] = await ethers.getSigners();
        ownerAddress = await owner.getAddress();
        const TransferBatcherFactory = await ethers.getContractFactory("TransactionBatcher");
        transferBatcher = await TransferBatcherFactory.deploy();
        const ERC20MockFactory = await ethers.getContractFactory("ERC20transferMock");
        erc20Transfer = await ERC20MockFactory.deploy();
        erc20TransferAddress = await erc20Transfer.getAddress();
        const ERC20MockNoArgsFactory = await ethers.getContractFactory("ERC20MockNoArgs");
        erc20 = await ERC20MockNoArgsFactory.deploy();
        erc20Address = await erc20.getAddress();
        transferBatcherAddress = await transferBatcher.getAddress();
        const multiCallFactory = await ethers.getContractFactory("MultiCall");
        multiCall = await multiCallFactory.deploy();
        multiCallAddress = await multiCall.getAddress();
    })
    it('should send tokens to erc20Transfer', async function () {
        await erc20.approve(erc20TransferAddress, 100);
        await erc20Transfer.sendToken(erc20Address, 100);
        const balance = await erc20.balanceOf(erc20TransferAddress);
        expect(balance).to.equal(BigInt(100))
    });
    it("Should batch transfer", async function () {
        
        const tx1 = {
            to: erc20Address,
            value: 0,
            data: erc20.interface.encodeFunctionData('approve', [erc20TransferAddress, 100])
        } as TransactionRequest;
        /*
        const tx2 = {
            to: erc20TransferAddress,
            value: 0,
            data: erc20Transfer.interface.encodeFunctionData('sendToken', [erc20Address, 100])
        } as TransactionRequest;
         */
        /*
        const tx3 = {
            to: erc20Address,
            value: 0,
            data: erc20.interface.encodeFunctionData('approve', [transferBatcherAddress, 100])
        } as TransactionRequest;

        const tx4 = {
            to: erc20TransferAddress,
            value: 0,
            data: erc20Transfer.interface.encodeFunctionData('sendToken', [ownerAddress, 100])
        } as TransactionRequest;
        */
        await sendTransaction(multiCall, multiCallAddress, [tx1], owner);

        const balance = await erc20.balanceOf(erc20TransferAddress);
        expect(balance).to.be.equal(100);
    });
});