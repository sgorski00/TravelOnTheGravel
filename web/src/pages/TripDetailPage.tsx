import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Divider,
    Paper,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import DeleteIcon from '@mui/icons-material/Delete'
import { deleteTrip, getTrip } from '../api/admin'
import type { AdminTripDetail } from '../types'

export function TripDetailPage() {
    const { id } = useParams()
    const navigate = useNavigate()

    const [trip, setTrip] = useState<AdminTripDetail | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)
    const [actionError, setActionError] = useState<string | null>(null)
    const [busy, setBusy] = useState(false)
    const [confirmOpen, setConfirmOpen] = useState(false)

    useEffect(() => {
        if (!id) return
        let active = true
        setLoading(true)
        setError(false)
        getTrip(Number(id))
            .then((data) => {
                if (active) setTrip(data)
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
    }, [id])

    async function handleDelete() {
        if (!trip) return
        setBusy(true)
        setActionError(null)
        try {
            await deleteTrip(trip.id)
            navigate('/trips', { replace: true })
        } catch {
            setActionError('Nie udało się usunąć podróży.')
            setBusy(false)
            setConfirmOpen(false)
        }
    }

    return (
        <>
            <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/trips')} sx={{ mb: 2 }}>
                Wróć do listy
            </Button>

            {loading && (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                    <CircularProgress />
                </Box>
            )}

            {error && <Alert severity="error">Nie udało się pobrać podróży.</Alert>}

            {trip && !loading && !error && (
                <Stack spacing={3}>
                    <Card>
                        <CardContent>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 2 }}>
                                <Typography variant="h5" gutterBottom>
                                    {trip.name}
                                </Typography>
                                <Button
                                    variant="outlined"
                                    color="error"
                                    startIcon={<DeleteIcon />}
                                    onClick={() => setConfirmOpen(true)}
                                    disabled={busy}
                                >
                                    Usuń podróż
                                </Button>
                            </Box>
                            <Stack spacing={1.5} sx={{ mt: 1 }}>
                                <Row label="Autor" value={trip.username} />
                                <Divider />
                                <Row label="Data początku" value={trip.startDate} />
                                <Divider />
                                <Row label="Data końca" value={trip.endDate ?? '—'} />
                                <Divider />
                                <Row label="Opis" value={trip.description ?? '—'} />
                                <Divider />
                                <Row label="Utworzono" value={new Date(trip.createdAt).toLocaleString('pl-PL')} />
                            </Stack>
                            {actionError && (
                                <Alert severity="error" sx={{ mt: 2 }}>
                                    {actionError}
                                </Alert>
                            )}
                        </CardContent>
                    </Card>

                    <Box>
                        <Typography variant="h6" gutterBottom>
                            Punkty ({trip.points.length})
                        </Typography>
                        <Paper>
                            <TableContainer>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>#</TableCell>
                                            <TableCell>Nazwa</TableCell>
                                            <TableCell>Kraj</TableCell>
                                            <TableCell>Szer.</TableCell>
                                            <TableCell>Dł.</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {trip.points.map((p) => (
                                            <TableRow key={p.id}>
                                                <TableCell>{p.position}</TableCell>
                                                <TableCell>{p.name}</TableCell>
                                                <TableCell>{p.countryCode ?? '—'}</TableCell>
                                                <TableCell>{p.latitude.toFixed(4)}</TableCell>
                                                <TableCell>{p.longitude.toFixed(4)}</TableCell>
                                            </TableRow>
                                        ))}
                                        {trip.points.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={5} align="center" sx={{ py: 2 }}>
                                                    Brak punktów.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Paper>
                    </Box>

                    <Box>
                        <Typography variant="h6" gutterBottom>
                            Odcinki ({trip.segments.length})
                        </Typography>
                        <Paper>
                            <TableContainer>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Z punktu</TableCell>
                                            <TableCell>Do punktu</TableCell>
                                            <TableCell>Transport</TableCell>
                                            <TableCell>Dystans</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {trip.segments.map((s) => (
                                            <TableRow key={s.id}>
                                                <TableCell>{pointName(trip, s.fromPointId)}</TableCell>
                                                <TableCell>{pointName(trip, s.toPointId)}</TableCell>
                                                <TableCell>
                                                    <Chip size="small" label={s.transportType} />
                                                </TableCell>
                                                <TableCell>
                                                    {s.distanceMeters != null ? `${(s.distanceMeters / 1000).toFixed(1)} km` : '—'}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {trip.segments.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={4} align="center" sx={{ py: 2 }}>
                                                    Brak odcinków.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Paper>
                    </Box>
                </Stack>
            )}

            <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
                <DialogTitle>Usunąć podróż?</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        Ta operacja jest nieodwracalna. Usunięte zostaną też wszystkie punkty i odcinki tej podróży.
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setConfirmOpen(false)} disabled={busy}>
                        Anuluj
                    </Button>
                    <Button color="error" onClick={handleDelete} disabled={busy}>
                        Usuń
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    )
}

function pointName(trip: AdminTripDetail, pointId: number): string {
    const point = trip.points.find((p) => p.id === pointId)
    return point ? point.name : `#${pointId}`
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
            <Typography color="text.secondary">{label}</Typography>
            <Typography sx={{ fontWeight: 500 }}>{value}</Typography>
        </Box>
    )
}
