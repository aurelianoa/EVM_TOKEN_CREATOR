// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.0;

import { PoolKey } from "../types/PoolKey.sol";

struct Plan {
    bytes actions;
    bytes[] params;
}

/// @notice Constructs a plan of actions to be executed on Pancakeswap v4.
library Planner {
    using Planner for Plan;
    uint256 constant TAKE = 0x12;
    uint128 internal constant OPEN_DELTA = 0;
    uint256 constant CLOSE_CURRENCY = 0x17;

    function init() internal pure returns (Plan memory plan) {
        return Plan({actions: bytes(""), params: new bytes[](0)});
    }

    function add(Plan memory plan, uint256 action, bytes memory param) internal pure returns (Plan memory) {
        bytes memory actions = new bytes(plan.params.length + 1);
        bytes[] memory params = new bytes[](plan.params.length + 1);

        for (uint256 i; i < params.length - 1; i++) {
            // Copy from plan.
            params[i] = plan.params[i];
            actions[i] = plan.actions[i];
        }
        params[params.length - 1] = param;
        actions[params.length - 1] = bytes1(uint8(action));

        plan.actions = actions;
        plan.params = params;

        return plan;
    }

    function finalizeModifyLiquidityWithClose(Plan memory plan, PoolKey memory poolKey)
        internal
        pure
        returns (bytes memory)
    {
        plan.add(CLOSE_CURRENCY, abi.encode(poolKey.currency0));
        plan.add(CLOSE_CURRENCY, abi.encode(poolKey.currency1));
        return plan.encode();
    }

    function finalizeModifyLiquidityWithTake(Plan memory plan, PoolKey memory poolKey, address takeRecipient)
        internal
        pure
        returns (bytes memory)
    {
        plan.add(TAKE, abi.encode(poolKey.currency0, takeRecipient, OPEN_DELTA));
        plan.add(TAKE, abi.encode(poolKey.currency1, takeRecipient, OPEN_DELTA));
        return plan.encode();
    }

    function encode(Plan memory plan) internal pure returns (bytes memory) {
        return abi.encode(plan.actions, plan.params);
    }
}