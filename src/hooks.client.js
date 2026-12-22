// The rescue screen has to know what went wrong; without this only «Internal Error» reaches it. Nothing leaves the phone.
export const handleError = ({error}) => ({message: error?.message || String(error), name: error?.name || 'Error', kind: error?.kind || '', details: error?.details || null});
