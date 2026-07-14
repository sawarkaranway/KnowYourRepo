function chunkCode(fileData, chunkSize = 100) {
  const chunks = []

  for (const file of fileData) {
    const lines = file.content.split('\n')

    for (let i = 0; i < lines.length; i += chunkSize) {
      const chunkLines = lines.slice(i, i + chunkSize)

      chunks.push({
        file: file.file,
        chunk: chunkLines.join('\n'),
        startLine: i + 1,
        endLine: i + chunkLines.length
      })
    }
  }

  return chunks
}

module.exports = { chunkCode }