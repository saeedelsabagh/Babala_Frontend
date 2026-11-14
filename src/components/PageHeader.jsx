import React from 'react'
import {Box,Typography} from '@mui/material'
export function PageHeader({description,children}){return <Box className="page-header">{description&&<Typography color="text.secondary" variant="body2">{description}</Typography>}{children}</Box>}