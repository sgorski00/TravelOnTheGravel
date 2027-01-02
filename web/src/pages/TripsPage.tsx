import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
    Alert,
    Box,
    Chip,
    CircularProgress,
    FormControl,
    InputLabel,
    MenuItem,
    Paper,
    Select,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TablePagination,
    TableRow,
    Typography,
} from '@mui/material'
import type { SelectChangeEvent } from '@mui/material'
import { getTrips } from '../api/admin'
import type { AdminTrip, Page } from '../types'

type Visibility = 'all' | 'public' | 'private'

export function TripsPage() {
    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()
    const userId = searchParams.get('userId')

    const [visibility, setVisibility] = useState<Visibility>('all')
    const [page, setPage] = useState(0)
    const [rowsPerPage, setRowsPerPage] = useState(20)
    const [data, setData] = useState<Page<AdminTrip> | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    useEffect(() => {
        let active = true
        setLoading(true)
        setError(false)
        getTrips({
            isPublic: visibility === 'all' ? undefined : visibility === 'public',
            userId: userId ? Number(userId) : undefined,
            page,
            size: rowsPerPage,
        })
            .then((res) => {
                if (active) setData(res)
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
    }, [visibility, userId, page, rowsPerPage])

    function handleVisibilityChange(e: SelectChangeEvent) {
        setVisibility(e.target.value as Visibility)
        setPage(0)
    }

    function clearUserFilter() {
        searchParams.delete('userId')
        setSearchParams(searchParams)
        setPage(0)
    }

    return (
        <>
            <Typography variant="h4" gutterBottom>
                Podróże
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, flexWrap: 'wrap' }}>
                <FormControl size="small" sx={{ minWidth: 220 }}>
                    <InputLabel id="visibility-label">Widoczność właściciela</InputLabel>
                    <Select
                        labelId="visibility-label"
                        label="Widoczność właściciela"
                        value={visibility}
                        onChange={handleVisibilityChange}
                    >
                        <MenuItem value="all">Wszystkie</MenuItem>
                        <MenuItem value="public">Profil publiczny</MenuItem>
                        <MenuItem value="private">Profil prywatny</MenuItem>
                    </Select>
                </FormControl>
                {userId && <Chip label={`Użytkownik #${userId}`} onDelete={clearUserFilter} />}
            </Box>

            {error && <Alert severity="error">Nie udało się pobrać podróży.</Alert>}

            <Paper>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Nazwa</TableCell>
                                <TableCell>Autor</TableCell>
                                <TableCell>Data początku</TableCell>
                                <TableCell>Data końca</TableCell>
                                <TableCell>Właściciel</TableCell>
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
                            {!loading &&
                                data?.content.map((trip) => (
                                    <TableRow
                                        key={trip.id}
                                        hover
                                        sx={{ cursor: 'pointer' }}
                                        onClick={() => navigate(`/trips/${trip.id}`)}
                                    >
                                        <TableCell>{trip.name}</TableCell>
                                        <TableCell>{trip.username}</TableCell>
                                        <TableCell>{trip.startDate}</TableCell>
                                        <TableCell>{trip.endDate ?? '—'}</TableCell>
                                        <TableCell>
                                            <Chip
                                                size="small"
                                                label={trip.ownerPublic ? 'Publiczny' : 'Prywatny'}
                                                color={trip.ownerPublic ? 'success' : 'default'}
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            {!loading && data?.content.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                                        Brak podróży.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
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
                    labelRowsPerPage="Wierszy na stronie"
                />
            </Paper>
        </>
    )
}
