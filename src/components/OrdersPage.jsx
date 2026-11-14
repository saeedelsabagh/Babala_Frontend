import React from 'react'
import {Box,Paper,Typography} from '@mui/material'
import {OrderTable} from './OrderTable'
import {ServerPagination,PageState} from './ServerPagination'
export function OrdersPage({source,onOpenOrder}){return <Paper className="content-panel"><Typography fontWeight={900} fontSize={20} mb={2}>الأوردرات</Typography><PageState source={source}/><Box className="table-scroll"><OrderTable orders={source.data.content} onOpen={onOpenOrder}/></Box><ServerPagination source={source} label="الأوردرات"/></Paper>}
