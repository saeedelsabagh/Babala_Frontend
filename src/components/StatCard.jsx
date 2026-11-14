import React from 'react'
import {Card,CardContent,Typography} from '@mui/material'
export function StatCard({label,value,note}){return <Card className="stat-card"><CardContent><Typography color="text.secondary" fontSize={13}>{label}</Typography><Typography className="stat-value">{value}</Typography>{note&&<Typography color="success.main" fontSize={11}>{note}</Typography>}</CardContent></Card>}