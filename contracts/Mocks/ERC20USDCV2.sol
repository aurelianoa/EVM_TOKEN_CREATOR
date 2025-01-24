// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract USDCV2 is ERC20, Ownable {
    constructor() ERC20("Circle USD TEST", "USDC") Ownable(msg.sender) {
        _mint(msg.sender, 1_000_000_000 * 10 ** 6);
    }
    function decimals() public view virtual override returns (uint8) {
        return 6;
    }
}
