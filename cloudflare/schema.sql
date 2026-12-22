CREATE TABLE IF NOT EXISTS records (
  bucket TEXT NOT NULL,
  id TEXT NOT NULL,
  value TEXT NOT NULL,
  etag TEXT NOT NULL,
  PRIMARY KEY(bucket,id)
) WITHOUT ROWID;

CREATE INDEX IF NOT EXISTS shadow_access_lookup ON records(json_extract(value, '$.accessKey')) WHERE bucket='shadow';
