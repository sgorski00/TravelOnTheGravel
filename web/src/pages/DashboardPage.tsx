import { useEffect, useState } from 'react'
import {
    Alert,
    Box,
    Card,
    CardContent,
    CircularProgress,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
} from '@mui/material'
import { getStats } from '../api/admin'
import type { AdminStats } from '../types'

const tiles: { key: 'users' | 'trips' | 'points' | 'countries'; label: string }[] = [
    { key: 'users', label: 'Użytkownicy' },
    { key: 'trips', label: 'Podróże' },
    { key: 'points', label: 'Punkty' },
    { key: 'countries', label: 'Odwiedzone państwa' },
]

export function DashboardPage() {
    const [stats, setStats] = useState<AdminStats | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    useEffect(() => {
        let active = true
        setLoading(true)
        setError(false)
        getStats()
            .then((data) => {
                if (active) setStats(data)
            })
            .catch(() => {
                if (active) setError(true)
            })
            .finally(() => {
                if (active) setLoading(false)
            })
        return () => {
            active = false
        }
    }, [])

    return (
        <>
            <Typography variant="h4" gutterBottom>
                Pulpit
            </Typography>

            {loading && (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                    <CircularProgress />
                </Box>
            )}

            {error && <Alert severity="error">Nie udało się pobrać statystyk.</Alert>}

            {stats && !loading && !error && (
                <>
                    <Box
                        sx={{
                            display: 'grid',
                            gap: 2,
                            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' },
                            mb: 4,
                        }}
                    >
                        {tiles.map((tile) => (
                            <Card key={tile.key}>
                                <CardContent>
                                    <Typography variant="body2" color="text.secondary" gutterBottom>
                                        {tile.label}
                                    </Typography>
                                    <Typography variant="h4">{stats[tile.key]}</Typography>
                                </CardContent>
                            </Card>
                        ))}
                    </Box>

                    <Typography variant="h6" gutterBottom>
                        Ostatnio zarejestrowani
                    </Typography>
                    <TableContainer component={Paper}>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell>Użytkownik</TableCell>
                                    <TableCell>E-mail</TableCell>
                                    <TableCell>Rola</TableCell>
                                    <TableCell>Data rejestracji</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {stats.recentUsers.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={4}>Brak użytkowników.</TableCell>
                                    </TableRow>
                                )}
                                {stats.recentUsers.map((u) => (
                                    <TableRow key={u.id}>
                                        <TableCell>{u.username}</TableCell>
                                        <TableCell>{u.email}</TableCell>
                                        <TableCell>{u.role}</TableCell>
                                        <TableCell>{new Date(u.createdAt).toLocaleString('pl-PL')}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </>
            )}
        </>
    )
}
