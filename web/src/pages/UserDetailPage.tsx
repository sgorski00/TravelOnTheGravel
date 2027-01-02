import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Divider,
    Stack,
    Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import BlockIcon from '@mui/icons-material/Block'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import DeleteIcon from '@mui/icons-material/Delete'
import { blockUser, deleteUser, getUser, unblockUser } from '../api/admin'
import { useAuth } from '../auth/AuthContext'
import type { AdminUserDetail } from '../types'

export function UserDetailPage() {
    const { id } = useParams()
    const navigate = useNavigate()
    const { admin } = useAuth()

    const [user, setUser] = useState<AdminUserDetail | null>(null)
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
        getUser(Number(id))
            .then((data) => {
                if (active) setUser(data)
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

    const isSelf = !!user && !!admin && user.username === admin.username

    async function handleToggleBlock() {
        if (!user) return
        setBusy(true)
        setActionError(null)
        try {
            const updated = user.blocked ? await unblockUser(user.id) : await blockUser(user.id)
            setUser({ ...user, blocked: updated.blocked })
        } catch {
            setActionError('Nie udało się zmienić statusu konta.')
        } finally {
            setBusy(false)
        }
    }

    async function handleDelete() {
        if (!user) return
        setBusy(true)
        setActionError(null)
        try {
            await deleteUser(user.id)
            navigate('/users', { replace: true })
        } catch {
            setActionError('Nie udało się usunąć konta.')
            setBusy(false)
            setConfirmOpen(false)
        }
    }

    return (
        <>
            <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/users')} sx={{ mb: 2 }}>
                Wróć do listy
            </Button>

            {loading && (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                    <CircularProgress />
                </Box>
            )}

            {error && <Alert severity="error">Nie udało się pobrać danych użytkownika.</Alert>}

            {user && !loading && !error && (
                <Card sx={{ maxWidth: 560 }}>
                    <CardContent>
                        <Typography variant="h5" gutterBottom>
                            {user.username}
                        </Typography>
                        <Stack spacing={1.5} sx={{ mt: 2 }}>
                            <Row label="E-mail" value={user.email} />
                            <Divider />
                            <Row label="Rola" value={user.role} />
                            <Divider />
                            <Row label="Status" value={user.blocked ? 'Zablokowany' : 'Aktywny'} />
                            <Divider />
                            <Row label="Profil publiczny" value={user.isPublic ? 'Tak' : 'Nie'} />
                            <Divider />
                            <Row label="Liczba podróży" value={String(user.tripCount)} />
                            <Divider />
                            <Row label="Zarejestrowano" value={new Date(user.createdAt).toLocaleString('pl-PL')} />
                        </Stack>

                        {actionError && (
                            <Alert severity="error" sx={{ mt: 2 }}>
                                {actionError}
                            </Alert>
                        )}

                        {isSelf ? (
                            <Alert severity="info" sx={{ mt: 2 }}>
                                To Twoje konto — nie można go zablokować ani usunąć.
                            </Alert>
                        ) : (
                            <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
                                <Button
                                    variant="outlined"
                                    color={user.blocked ? 'success' : 'warning'}
                                    startIcon={user.blocked ? <CheckCircleIcon /> : <BlockIcon />}
                                    onClick={handleToggleBlock}
                                    disabled={busy}
                                >
                                    {user.blocked ? 'Odblokuj' : 'Zablokuj'}
                                </Button>
                                <Button
                                    variant="outlined"
                                    color="error"
                                    startIcon={<DeleteIcon />}
                                    onClick={() => setConfirmOpen(true)}
                                    disabled={busy}
                                >
                                    Usuń konto
                                </Button>
                            </Stack>
                        )}
                    </CardContent>
                </Card>
            )}

            <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
                <DialogTitle>Usunąć konto?</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        Ta operacja jest nieodwracalna. Usunięte zostaną też wszystkie podróże, punkty i odcinki tego
                        użytkownika.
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

function Row({ label, value }: { label: string; value: string }) {
    return (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
            <Typography color="text.secondary">{label}</Typography>
            <Typography sx={{ fontWeight: 500 }}>{value}</Typography>
        </Box>
    )
}
