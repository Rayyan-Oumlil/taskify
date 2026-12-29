package gateway

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"strconv"
	"strings"
	"time"
)

// SessionTTL is how long a visitor keeps the same demo workspace.
const SessionTTL = 7 * 24 * time.Hour

var errToken = errors.New("invalid or expired session")

func newWorkspace() (string, error) {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}

func mac(secret []byte, payload string) string {
	h := hmac.New(sha256.New, secret)
	h.Write([]byte(payload))
	return base64.RawURLEncoding.EncodeToString(h.Sum(nil))
}

func signToken(secret []byte, workspace string, expires time.Time) string {
	payload := workspace + "." + strconv.FormatInt(expires.Unix(), 10)
	return payload + "." + mac(secret, payload)
}

func verifyToken(secret []byte, token string, now time.Time) (string, error) {
	parts := strings.Split(token, ".")
	if len(parts) != 3 || !hmac.Equal([]byte(parts[2]), []byte(mac(secret, parts[0]+"."+parts[1]))) {
		return "", errToken
	}
	expires, err := strconv.ParseInt(parts[1], 10, 64)
	if err != nil || now.Unix() >= expires {
		return "", errToken
	}
	return parts[0], nil
}
