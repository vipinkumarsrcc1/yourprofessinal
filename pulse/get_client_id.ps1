$r = Invoke-RestMethod -Uri 'https://www.googleapis.com/identitytoolkit/v3/relyingparty/getProjectConfig?key=AIzaSyAtRfD2INjl4wBjxizhnnF0U_YhWxdc0d8'
$googleIdp = $r.idpConfig | Where-Object { $_.provider -eq 'google.com' }
Write-Output "CLIENT_ID_IS: $($googleIdp.clientId)"
