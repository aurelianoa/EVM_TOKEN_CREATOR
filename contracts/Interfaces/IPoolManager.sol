//SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { PoolKey } from "../types/PoolKey.sol";
interface IPoolManager {
  function initialize(PoolKey memory key, uint160 sqrtPriceX96, bytes calldata hookData)
        external
        returns (int24 tick);
  function getSlot0(bytes32 id)
        external
        view
        returns (uint160 sqrtPriceX96, int24 tick, uint24 protocolFee, uint24 lpFee);
}