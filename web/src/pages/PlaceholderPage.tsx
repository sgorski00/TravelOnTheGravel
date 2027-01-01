import { Typography } from '@mui/material'

export function PlaceholderPage({ title }: { title: string }) {
    return (
        <>
            <Typography variant="h4" gutterBottom>
                {title}
            </Typography>
            <Typography color="text.secondary">W budowie.</Typography>
        </>
    )
}
