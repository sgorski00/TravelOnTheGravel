import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    Alert,
    CircularProgress,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TablePagination,
    TableRow,
    TableSortLabel,
    TextField,
    Typography,
} from '@mui/material'
import { getUsers } from '../api/admin'
import type { AdminUser, Page } from '../types'

type Order = 'asc' | 'desc'

export function UsersPage() {
    const navigate = useNavigate()
    const [q, setQ] = useState('')
    const [page, setPage] = useState(0)
    const [rowsPerPage, setRowsPerPage] = useState(20)
    const [orderBy, setOrderBy] = useState('createdAt')
    const [order, setOrder] = useState<Order>('desc')

    const [data, setData] = useState<Page<AdminUser> | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    const sort = useMemo(() => `${orderBy},${order}`, [orderBy, order])

    useEffect(() => {
        let active = true
        const handle = setTimeout(() => {
            setLoading(true)
            setError(false)
            getUsers({ q, page, size: rowsPerPage, sort })
                .then((res) => {
                    if (active) setData(res)
                })
                .catch(() => {
                    if (active) setError(true)
                })
                .finally(() => {
                    if (active) setLoading(false)
                })
        }, 300)
        return () => {
            active = false
            clearTimeout(handle)
        }
    }, [q, page, rowsPerPage, sort])

    function handleSort(column: string) {
        if (orderBy === column) {
            setOrder(order === 'asc' ? 'desc' : 'asc')
        } else {
            setOrderBy(column)
            setOrder('asc')
        }
        setPage(0)
    }

    return (
        <>
            <Typography variant="h4" gutterBottom>
                Użytkownicy
            </Typography>

            <TextField
                label="Szukaj (nazwa lub e-mail)"
                value={q}
                onChange={(e) => {
                    setQ(e.target.value)
                    setPage(0)
                }}
                size="small"
                sx={{ mb: 2, width: 360, maxWidth: '100%' }}
            />

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    Nie udało się pobrać listy użytkowników.
                </Alert>
            )}

            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell sortDirection={orderBy === 'username' ? order : false}>
                                <TableSortLabel
                                    active={orderBy === 'username'}
                                    direction={orderBy === 'username' ? order : 'asc'}
                                    onClick={() => handleSort('username')}
                                >
                                    Użytkownik
                                </TableSortLabel>
                            </TableCell>
                            <TableCell sortDirection={orderBy === 'email' ? order : false}>
                                <TableSortLabel
                                    active={orderBy === 'email'}
                                    direction={orderBy === 'email' ? order : 'asc'}
                                    onClick={() => handleSort('email')}
                                >
                                    E-mail
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>Rola</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell sortDirection={orderBy === 'createdAt' ? order : false}>
                                <TableSortLabel
                                    active={orderBy === 'createdAt'}
                                    direction={orderBy === 'createdAt' ? order : 'asc'}
                                    onClick={() => handleSort('createdAt')}
                                >
                                    Zarejestrowano
                                </TableSortLabel>
                            </TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {loading && (
                            <TableRow>
                                <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                                    <CircularProgress size={28} />
                                </TableCell>
                            </TableRow>
                        )}
                        {!loading && data?.content.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={5}>Brak wyników.</TableCell>
                            </TableRow>
                        )}
                        {!loading &&
                            data?.content.map((u) => (
                                <TableRow
                                    key={u.id}
                                    hover
                                    sx={{ cursor: 'pointer' }}
                                    onClick={() => navigate(`/users/${u.id}`)}
                                >
                                    <TableCell>{u.username}</TableCell>
                                    <TableCell>{u.email}</TableCell>
                                    <TableCell>{u.role}</TableCell>
                                    <TableCell>{u.blocked ? 'Zablokowany' : 'Aktywny'}</TableCell>
                                    <TableCell>{new Date(u.createdAt).toLocaleString('pl-PL')}</TableCell>
                                </TableRow>
                            ))}
                    </TableBody>
                </Table>
                <TablePagination
                    component="div"
                    count={data?.page.totalElements ?? 0}
                    page={page}
                    onPageChange={(_, newPage) => setPage(newPage)}
                    rowsPerPage={rowsPerPage}
                    onRowsPerPageChange={(e) => {
                        setRowsPerPage(parseInt(e.target.value, 10))
                        setPage(0)
                    }}
                    rowsPerPageOptions={[10, 20, 50]}
                    labelRowsPerPage="Na stronie:"
                />
            </TableContainer>
        </>
    )
}
